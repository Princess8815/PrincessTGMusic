using System;
using System.Collections.Generic;
using Godot;

namespace AxolotlRpg;

public partial class Willowfin
{
    private Node3D? plotMesh;
    private readonly Dictionary<Color, StandardMaterial3D> palette = new();

    private StandardMaterial3D Material(Color color)
    {
        if (!palette.TryGetValue(color, out var material))
            palette[color] = material = new StandardMaterial3D { AlbedoColor = color, Roughness = .92f };
        return material;
    }

    private MeshInstance3D Box(Node3D parent, Vector3 center, Vector3 size, string color, bool solid = false)
    {
        var mesh = new MeshInstance3D { Mesh = new BoxMesh { Size = size }, Position = center,
            MaterialOverride = Material(new Color(color)) };
        parent.AddChild(mesh);
        if (solid)
        {
            var body = new StaticBody3D();
            mesh.AddChild(body);
            body.AddChild(new CollisionShape3D { Shape = new BoxShape3D { Size = size } });
        }
        return mesh;
    }

    private MeshInstance3D Orb(Node3D parent, Vector3 center, Vector3 scale, Color color, float roll = 0)
    {
        var mesh = new MeshInstance3D { Mesh = new SphereMesh { Radius = .5f, Height = 1, RadialSegments = 12, Rings = 7 },
            Position = center, Scale = scale, Rotation = new Vector3(0,0,roll), MaterialOverride = Material(color) };
        parent.AddChild(mesh);
        return mesh;
    }

    private Node3D Axolotl(Color skin, Color gills, bool flower)
    {
        var root = new Node3D();
        Orb(root,new(0,.48f,.08f),new(.66f,.72f,.78f),skin);
        Orb(root,new(0,.77f,-.20f),new(.91f,.57f,.61f),skin);
        Orb(root,new(0,.46f,-.19f),new(.48f,.52f,.23f),skin.Lightened(.57f));
        Orb(root,new(0,.38f,.57f),new(.19f,.35f,.76f),skin.Darkened(.06f));
        foreach (int side in new[]{-1,1})
        {
            Orb(root,new(side*.26f,.13f,-.12f),new(.27f,.22f,.38f),skin);
            Orb(root,new(side*.28f,.46f,-.13f),new(.22f,.28f,.22f),skin);
            Orb(root,new(side*.20f,.78f,-.48f),new(.10f,.13f,.07f),new Color("#2c2036"));
            Orb(root,new(side*.20f+.016f,.81f,-.513f),new(.032f,.035f,.019f),Colors.White);
            Orb(root,new(side*.30f,.70f,-.45f),new(.11f,.055f,.07f),gills.Lightened(.25f));
            for (int i=0;i<3;i++)
                Orb(root,new(side*(.48f+.018f*i),.70f+.11f*i,-.10f),new(.30f,.11f,.13f),gills,side*(.09f+i*.21f));
        }
        if (flower)
        {
            for (int i=0;i<5;i++)
            {
                float a = i * Mathf.Tau / 5;
                Orb(root,new(.24f+Mathf.Cos(a)*.085f,1.04f+Mathf.Sin(a)*.085f,-.24f),new(.12f,.12f,.065f),new Color("#fce8a1"));
            }
            Orb(root,new(.24f,1.04f,-.28f),new(.09f,.09f,.05f),new Color("#dc843d"));
        }
        return root;
    }

    private void BuildHouse()
    {
        Box(area,new(4.5f,-.16f,4.5f),new(10,.30f,10),"#bd9067",true);
        for (int z=0;z<house.Height;z++)
        for (int x=0;x<house.Width;x++)
        {
            if (house.Tiles[z][x]=='#')
                Box(area,new(x,1.13f,z),new(1,2.26f,1),"#c6a48a",true);
            else if (house.Tiles[z][x] != 'D')
                Box(area,new(x,.001f,z),new(.995f,.018f,.995f),((x+z)%2==0 ? "#a97a55":"#b88860"));
        }
        Box(area,new(2,.28f,2.55f),new(.91f,.56f,1.84f),"#795039",true);
        Box(area,new(2,.58f,2.51f),new(.82f,.19f,1.69f),"#a87ea7");
        Box(area,new(2,.72f,1.99f),new(.64f,.16f,.42f),"#ffead1");
        Box(area,new(7,.90f,2),new(.9f,1.8f,.61f),"#7c563f",true);
        Box(area,new(4.6f,.025f,5.6f),new(3.6f,.03f,2.14f),"#896584");
        Box(area,new(5,1.81f,9),new(.95f,.38f,.36f),"#604635",true);
        Box(area,new(5,.80f,9.41f),new(.96f,1.6f,.17f),"#755238",true);
        Sign("Outside",new(5,2.24f,8.80f));
        var lamp = new OmniLight3D { Position = new Vector3(4.5f,2.6f,4.2f), LightColor = new Color("#ffe2aa"),
            LightEnergy = 1.4f, OmniRange = 10 };
        area.AddChild(lamp);
    }

    private void BuildFarm()
    {
        plotMesh = null;
        Box(area,new((farm.Width-1)/2f,-.18f,(farm.Height-1)/2f),
            new(farm.Width,.35f,farm.Height),"#83b675",true);
        var rng = new Random(7832);
        for (int z=0;z<farm.Height;z++)
        for (int x=0;x<farm.Width;x++)
        {
            var tile=farm.Tiles[z][x];
            switch (tile)
            {
                case 'P':
                    Box(area,new(x,.003f,z),new(1,.02f,1),(x+z)%3==0 ? "#bb9b75":"#c0a27e");
                    break;
                case 'T':
                case 'O':
                    Tree(new(x,0,z),1.05f+(float)rng.NextDouble()*.72f,(x+z)%3==0);
                    break;
                case 'G' or 'S' when rng.Next(6)==0 && new Vector3(x,0,z).DistanceTo(Plot) > 1.18f:
                    Orb(area,new(x+.12f,.065f,z+.15f),new(.12f,.14f,.12f),new Color((x+z)%2==0 ? "#e9c878":"#f4aec2"));
                    break;
            }
        }
        foreach (var b in farm.Buildings ?? Array.Empty<Building>())
        {
            float midX = b.X+(b.Width-1)*.5f, midZ = b.Y+(b.Height-1)*.5f;
            Box(area,new(midX,1.15f,midZ),new(b.Width,2.30f,b.Height),"#ddbb8d",true);
            // Two sloping roof faces over the original farmhouse footprint.
            for (int i = -1; i<=1; i+=2)
            {
                var roof = Box(area,new(midX,2.64f,midZ+i*.80f),new(b.Width+.75f,.21f,2.0f),"#795166");
                roof.Rotation = new Vector3(i*.40f,0,0);
            }
            Box(area,new(DoorOut.X,.83f,b.Y+b.Height-.48f),new(.83f,1.66f,.10f),"#624638");
            Box(area,new(DoorOut.X, .04f, DoorOut.Z-.42f),new(1.31f,.10f,.53f),"#9d7758",true);
            for (int i=-1;i<=1;i+=2)
            {
                float x = DoorOut.X + i*1.62f;
                Box(area,new(x,1.34f,b.Y+b.Height-.47f),new(.76f,.66f,.12f),"#fdf1cd");
                Box(area,new(x,1.34f,b.Y+b.Height-.40f),new(.60f,.50f,.06f),"#84b8c6");
            }
        }
        var marina = Axolotl(new Color("#e987b0"),new Color("#ad426d"),true);
        area.AddChild(marina);
        marina.Position = Marina;
        Sign("Marina",Marina + new Vector3(0,1.41f,0));
        Sign("Practice plot",Plot+new Vector3(0,.64f,-.22f));
        RefreshPlot();
    }

    private void Tree(Vector3 p,float s,bool pale)
    {
        Box(area,p+new Vector3(.03f,s*.49f,0),new Vector3(.25f,s*.98f,.25f),"#725647",true);
        var tint = new Color(pale ? "#50866e":"#427966");
        Orb(area,p+new Vector3(0,s*1.16f,0),new Vector3(1.13f,1.23f,1.15f)*s,tint);
        Orb(area,p+new Vector3(-.24f,s,.21f),new Vector3(.87f,.78f,.85f)*s,tint.Lightened(.10f));
    }

    private void RefreshPlot()
    {
        if (plotMesh is not null) { area.RemoveChild(plotMesh); plotMesh.QueueFree(); }
        plotMesh = new Node3D { Position = Plot };
        area.AddChild(plotMesh);
        Box(plotMesh,new(0,.022f,0),new(1.05f,.044f,1.05f),stage switch {
            >=4 => "#584333", >=2 => "#926b50", _ => "#bdac72"
        });
        if (stage >= 3)
        {
            for (int i = -1; i <= 1; i++)
            {
                var center = new Vector3(i*.25f,.12f,0);
                var color = new Color(stage >=4 ? "#9bd56b":"#8fb66c");
                Orb(plotMesh,center,new(.08f,.20f,.085f),color);
                Orb(plotMesh,center+new Vector3(.045f,.061f,0),new(.14f,.053f,.09f),color,.4f);
            }
        }
    }

    private void Sign(string message, Vector3 position)
    {
        area.AddChild(new Label3D { Text = message, Position = position,
            Billboard = BaseMaterial3D.BillboardModeEnum.Enabled, FontSize = 42, PixelSize = .005f,
            Modulate = new Color("#fff3d5"), OutlineSize=10 });
    }
}
