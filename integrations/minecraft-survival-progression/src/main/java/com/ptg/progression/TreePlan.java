package com.ptg.progression;
import java.util.*;

public final class TreePlan {
    public record Point(int x,int y,int z) {
        public Point offset(int a,int b,int c){return new Point(x+a,y+b,z+c);}
    }
    public interface Grid {
        boolean loaded(Point p);
        boolean sameLog(Point p);
        boolean playerPlaced(Point p);
        boolean permitted(Point p);
        boolean leaves(Point p);
        boolean soil(Point p);
    }
    private static final List<int[]> DIR=neighbors();
    private static List<int[]> neighbors(){
        List<int[]> result=new ArrayList<>();
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++)if(x!=0||y!=0||z!=0)result.add(new int[]{x,y,z});
        return result;
    }
    public static List<Point> collect(Grid grid,Point start){
        if(!grid.loaded(start)||!grid.sameLog(start))return List.of();
        Set<Point> found=new HashSet<>();ArrayDeque<Point> queue=new ArrayDeque<>();
        found.add(start);queue.add(start);
        while(!queue.isEmpty()){
            Point p=queue.remove();
            if(grid.playerPlaced(p)||!grid.permitted(p))return List.of();
            for(int[] dir:DIR){
                Point next=p.offset(dir[0],dir[1],dir[2]);
                if(found.contains(next))continue;
                if(!grid.loaded(next))return List.of(); // no unexpected chunk generation
                if(!grid.sameLog(next))continue;
                if(Math.abs(next.x-start.x)>12||Math.abs(next.z-start.z)>12||Math.abs(next.y-start.y)>48
                    ||found.size()>=SkillRules.MAX_TREE_LOGS)return List.of();
                found.add(next);queue.add(next);
            }
        }
        if(found.size()<3)return List.of();
        int minY=found.stream().mapToInt(Point::y).min().orElse(start.y);
        List<Point> roots=found.stream().filter(p->p.y==minY).toList();
        if(roots.size()>4)return List.of();
        int minX=roots.stream().mapToInt(Point::x).min().orElse(0),maxX=roots.stream().mapToInt(Point::x).max().orElse(0);
        int minZ=roots.stream().mapToInt(Point::z).min().orElse(0),maxZ=roots.stream().mapToInt(Point::z).max().orElse(0);
        // Reject two joined trunks/buildings rather than felling forests.
        if(maxX-minX>1||maxZ-minZ>1||roots.stream().noneMatch(p->grid.soil(p.offset(0,-1,0))))return List.of();
        boolean canopy=false;
        for(Point p:found){
            if(p.y<minY+2)continue;
            for(int x=-2;x<=2&&!canopy;x++)for(int y=-1;y<=2&&!canopy;y++)for(int z=-2;z<=2&&!canopy;z++){
                Point neighbor=p.offset(x,y,z);
                if(grid.loaded(neighbor)&&grid.leaves(neighbor))canopy=true;
            }
            if(canopy)break;
        }
        if(!canopy)return List.of();
        return found.stream().sorted(Comparator.comparingInt(Point::y).reversed()
              .thenComparingInt(Point::x).thenComparingInt(Point::z)).toList();
    }
}
