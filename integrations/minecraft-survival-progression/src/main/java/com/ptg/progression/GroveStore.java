package com.ptg.progression;

import com.google.gson.Gson;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.Identifier;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.tags.BlockTags;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BlockStateProperties;
import java.nio.file.*;
import java.io.IOException;
import java.util.*;

/** Registered world-generated trees only: position identity, original shape, persistent regrowth clock. */
final class GroveStore {
    static final int MAX_LEAVES=1024;
    static final class Piece {
        long pos; String block; String axis;
        Piece(){}
        Piece(BlockPos pos,BlockState state){
            this.pos=pos.asLong();block=BuiltInRegistries.BLOCK.getKey(state.getBlock()).toString();
            if(state.hasProperty(BlockStateProperties.AXIS))axis=state.getValue(BlockStateProperties.AXIS).getName();
        }
        BlockPos position(){return BlockPos.of(pos);}
        BlockState state(){
            Block b=BuiltInRegistries.BLOCK.getValue(Identifier.parse(block));
            BlockState state=b.defaultBlockState();
            if(axis!=null&&state.hasProperty(BlockStateProperties.AXIS))state=state.setValue(BlockStateProperties.AXIS,Direction.Axis.byName(axis));
            return state;
        }
        boolean matches(BlockState s){return BuiltInRegistries.BLOCK.getKey(s.getBlock()).toString().equals(block);}
    }
    static final class Node {
        String world; int level; long root,readyAt;
        List<Piece> logs=new ArrayList<>(),leaves=new ArrayList<>();
        Node(){}
    }
    static final class Data {int schema=1; List<Node> nodes=new ArrayList<>();}
    record Key(String world,long pos){}
    private final Path file; private final Gson gson=new Gson();private Data data;
    private final Map<Key,Node> logs=new HashMap<>(),pieces=new HashMap<>();
    private boolean dirty;
    GroveStore(Path file)throws IOException{
        this.file=file;
        if(Files.exists(file)){
            try{
                data=gson.fromJson(Files.readString(file),Data.class);
                if(data==null||data.schema!=1||data.nodes==null)throw new IllegalArgumentException("invalid grove store");
                for(Node n:data.nodes)index(n);
            }catch(RuntimeException e){throw new IOException("Invalid registered tree file; refusing to replace it.",e);}
        }else data=new Data();
    }
    private void index(Node n){
        if(n==null||n.world==null||n.level<1||n.level>120||n.logs==null||n.logs.isEmpty()||n.logs.size()>SkillRules.MAX_TREE_LOGS||n.leaves==null||n.leaves.size()>MAX_LEAVES)throw new IllegalArgumentException("invalid tree record");
        for(Piece p:n.logs){if(p==null||p.block==null||pieces.putIfAbsent(new Key(n.world,p.pos),n)!=null)throw new IllegalArgumentException("overlapping tree record"); logs.put(new Key(n.world,p.pos),n);}
        for(Piece p:n.leaves){if(p==null||p.block==null||pieces.putIfAbsent(new Key(n.world,p.pos),n)!=null)throw new IllegalArgumentException("overlapping leaves");}
    }
    static String dim(ServerLevel level){return level.dimension().identifier().toString();}
    Node at(ServerLevel level,BlockPos pos){return logs.get(new Key(dim(level),pos.asLong()));}
    boolean protectedPiece(ServerLevel level,BlockPos pos){return pieces.containsKey(new Key(dim(level),pos.asLong()));}
    boolean eligible(ServerLevel level,BlockPos pos,BlockState state){
        Node n=at(level,pos);if(n==null||n.readyAt!=0)return false;
        return n.logs.stream().anyMatch(p->p.pos==pos.asLong()&&p.matches(state));
    }
    boolean register(ServerLevel level,BlockPos root,List<BlockPos> positions,int required)throws IOException{
        if(positions.isEmpty()||positions.size()>SkillRules.MAX_TREE_LOGS)return false;
        Node n=new Node();n.world=dim(level);n.root=root.asLong();n.level=required;Set<Long> selected=new HashSet<>();
        for(BlockPos p:positions){if(!level.hasChunkAt(p)||protectedPiece(level,p)||!selected.add(p.asLong()))return false;n.logs.add(new Piece(p,level.getBlockState(p)));}
        for(BlockPos log:positions)for(int dx=-3;dx<=3;dx++)for(int dy=-2;dy<=3;dy++)for(int dz=-3;dz<=3;dz++){
            if(n.leaves.size()>=MAX_LEAVES)break;
            BlockPos p=log.offset(dx,dy,dz);if(!level.hasChunkAt(p)||selected.contains(p.asLong())||protectedPiece(level,p))continue;
            BlockState s=level.getBlockState(p);
            if(s.is(BlockTags.LEAVES)||s.is(Blocks.NETHER_WART_BLOCK)||s.is(Blocks.WARPED_WART_BLOCK)){selected.add(p.asLong());n.leaves.add(new Piece(p,s));}
        }
        index(n);data.nodes.add(n);dirty=true;try{flush();return true;}catch(IOException e){remove(n);throw e;}
    }
    private void remove(Node n){
        data.nodes.remove(n);for(Piece p:n.logs){logs.remove(new Key(n.world,p.pos));pieces.remove(new Key(n.world,p.pos));}for(Piece p:n.leaves)pieces.remove(new Key(n.world,p.pos));dirty=true;
    }
    boolean unregister(ServerLevel level,BlockPos pos)throws IOException{
        Node n=at(level,pos);if(n==null)return false;remove(n);try{flush();return true;}catch(IOException e){index(n);data.nodes.add(n);dirty=true;throw e;}
    }
    List<BlockPos> remaining(ServerLevel level,Node n){
        if(n==null||n.readyAt!=0)return List.of();List<BlockPos> result=new ArrayList<>();
        for(Piece p:n.logs){
            BlockPos pos=p.position();if(!level.hasChunkAt(pos))return List.of();
            if(p.matches(level.getBlockState(pos)))result.add(pos);
        }
        return result;
    }
    void finishIfEmpty(ServerLevel level,BlockPos pos)throws IOException{
        Node n=at(level,pos);if(n==null||n.readyAt!=0)return;
        for(Piece piece:n.logs){
            if(!level.hasChunkAt(piece.position())||piece.matches(level.getBlockState(piece.position())))return;
        }
        n.readyAt=System.currentTimeMillis()+cooldown(n.level);dirty=true;flush();
        // Clear only the original registered canopy; no player build or unrelated vegetation.
        for(Piece piece:n.leaves)if(level.hasChunkAt(piece.position())&&piece.matches(level.getBlockState(piece.position())))level.setBlockAndUpdate(piece.position(),Blocks.AIR.defaultBlockState());
    }
    static long cooldown(int required){return (30L+2L*required)*1000L;}
    void tick(MinecraftServer server)throws IOException{
        long now=System.currentTimeMillis();
        for(Node n:data.nodes){
            ServerLevel level=server.getLevel(ResourceKey.create(Registries.DIMENSION,Identifier.parse(n.world)));
            if(level==null||!level.hasChunkAt(BlockPos.of(n.root)))continue;
            if(n.readyAt==0){finishIfEmpty(level,BlockPos.of(n.root));continue;}
            if(now<n.readyAt)continue;
            List<Piece> all=new ArrayList<>(n.logs);all.addAll(n.leaves);
            boolean clear=true;
            for(Piece p:all){BlockPos pos=p.position();if(!level.hasChunkAt(pos)){clear=false;break;}BlockState s=level.getBlockState(pos);if(!s.isAir()&&!p.matches(s)){clear=false;break;}}
            if(!clear)continue;
            boolean restored=true;
            for(Piece p:all){
                BlockState state=p.state();
                if(state.hasProperty(BlockStateProperties.PERSISTENT))state=state.setValue(BlockStateProperties.PERSISTENT,true);
                if(!p.matches(level.getBlockState(p.position()))&&!level.setBlockAndUpdate(p.position(),state)){restored=false;break;}
            }
            if(restored){n.readyAt=0;dirty=true;}
        }
        flush();
    }
    void flush()throws IOException{
        if(!dirty)return;
        Files.createDirectories(file.getParent());Path tmp=file.resolveSibling(file.getFileName()+".tmp");
        Files.writeString(tmp,gson.toJson(data));
        try{Files.move(tmp,file,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}catch(AtomicMoveNotSupportedException ignored){Files.move(tmp,file,StandardCopyOption.REPLACE_EXISTING);}
        dirty=false;
    }
}
