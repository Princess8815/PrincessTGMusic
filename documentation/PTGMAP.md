# PTG Map file format (v1)

A .ptgmap file is UTF-8 JSON. It is a design blueprint, not a directly executable RPG map. The editor does not require login, Firebase, or a paid membership.

Root object: format="ptgmap", version=1, name, notes, root.
Each grid: name, width, height, notes, cells (sparse object keyed by "x,y").
Coordinates are local integers: (0,0) is top left, +x east, +y south. Each cell represents one unit square in SVG vector space. Child grids subdivide a parent cell conceptually; their coordinates are independent, not automatically game-tile dimensions. A cell can contain terrain, color, label, region, climate, entity, exit, elevation, walkable, memberOnly, notes, child. Exit strings are design instructions, not executable links. Omitted cells are blank; omitted walkable is unspecified. Child grids may contain further child grids.

Limits: width/height 1–256 each, nesting depth 12 below root, 2,048 grids, 200,000 stored cells, 32 MiB serialized. Browser draft storage is best effort; exported files are the portable authoritative copy.

Example:
```json
{"format":"ptgmap","version":1,"name":"Axolotl world","notes":"","root":{"name":"World","width":32,"height":32,"notes":"","cells":{"3,5":{"terrain":"grass","label":"Willowfin","region":"Willowfin","climate":"Temperate","child":{"name":"Village","width":36,"height":24,"notes":"","cells":{"9,11":{"terrain":"path","label":"Spawn","walkable":true,"notes":"Player starts here"}}}}}}}
```

For RPG conversion: use grid names and coordinate paths as stable area identifiers, translate terrain to the RPG's tile alphabet, use labels/notes/entities to define buildings and NPCs, and interpret explicit exit destinations and walkability. Ask before inventing ambiguous connections or scale. The editor does not change live RPG content.

A memberOnly:true cell marks that area and its descendants as paid-member-only in the blueprint; omitted means no additional restriction. The editor shows an amber dashed border. Runtime access enforcement must be implemented separately.

## Special and navigation

The editor calls the legacy memberOnly field Special so it can be used for arbitrary design purposes. Checking it marks all cells of every attached descendant grid. Clearing one cell clears its descendants and ancestor flags while retaining its siblings. Gold glow denotes a fully marked cell; dashed gold denotes a cell with marked descendants. Existing memberOnly files are expanded on import. For RPG conversion, interpret Special as membership-required only when specified by the designer. Use the adjacent parent-cell arrows to move between existing sibling grids. On the canvas, Alt+arrow navigates sibling grids, as do ordinary arrow keys when no cell is selected; ordinary arrows otherwise move selection within the current grid.
