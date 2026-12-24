package com.ptg.progression;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static com.ptg.progression.TreePlan.*;

class TreePlanTest{
 static class Fixture implements Grid{
    Set<Point> logs=new HashSet<>(),placed=new HashSet<>(),blocked=new HashSet<>(),leaves=new HashSet<>(),soil=new HashSet<>(),unloaded=new HashSet<>();
    public boolean loaded(Point p){return !unloaded.contains(p);}
    public boolean sameLog(Point p){return logs.contains(p);}
    public boolean playerPlaced(Point p){return placed.contains(p);}
    public boolean permitted(Point p){return !blocked.contains(p);}
    public boolean leaves(Point p){return leaves.contains(p);}
    public boolean soil(Point p){return soil.contains(p);}
 }
 static Point p(int x,int y,int z){return new Point(x,y,z);}
 Fixture tree(){
    Fixture f=new Fixture();
    for(int y=1;y<=5;y++)f.logs.add(p(0,y,0));f.leaves.add(p(1,5,0));f.soil.add(p(0,0,0));
    return f;
 }
 @Test void naturalTreeTopFirstOneTree(){
    Fixture f=tree();f.logs.add(p(5,5,0));List<Point> trees=collect(f,p(0,2,0));
    assertEquals(5,trees.size());assertEquals(p(0,5,0),trees.getFirst());assertEquals(p(0,1,0),trees.getLast());
 }
 @Test void deniedEntireConnectedTree(){
    Fixture f=tree();f.blocked.add(p(0,4,0));assertTrue(collect(f,p(0,1,0)).isEmpty());
    f.blocked.clear();f.placed.add(p(0,4,0));assertTrue(collect(f,p(0,1,0)).isEmpty());
 }
 @Test void refusesBuildingsAndJoinedTrunks(){
    Fixture f=tree();f.leaves.clear();assertTrue(collect(f,p(0,1,0)).isEmpty());
    f=tree();f.logs.add(p(1,1,0));f.logs.add(p(2,1,0));assertTrue(collect(f,p(0,1,0)).isEmpty());
 }
 @Test void neverLoadsUnknownChunks(){
    Fixture f=tree();f.unloaded.add(p(1,1,0));assertTrue(collect(f,p(0,1,0)).isEmpty());
 }
 @Test void sizeGuardPreventsMassDestruction(){
    Fixture f=tree();for(int x=0;x<13;x++)for(int z=0;z<13;z++)for(int y=1;y<=3;y++)f.logs.add(p(x,y,z));
    assertTrue(collect(f,p(0,1,0)).isEmpty());
 }
}
