# Polyhedral Maze

Interactive 3D maze generator on polyhedral surfaces — from the Platonic
solids to genus-1 toroids.

Generate perfect mazes (unique-solution spanning trees) on all 5 Platonic, all
13 Archimedean, all 13 Catalan, the 5 non-Platonic convex deltahedra, 10
uniform prisms & antiprisms, 8 uniform bipyramids & trapezohedra, 87
Johnson solids (cupolas, rotundas, bicupolas, pyramids, elongated/gyroelongated
variants and bicupolae, the gyrobifastigium, augmented prisms / dodecahedra /
truncated solids, diminished icosahedra, gyrate/diminished
rhombicosidodecahedra, and the 8 sporadic Johnson solids J85–J92), and 3
toroidal (genus-1) polyhedra — 144 shapes in total — and explore them in an
interactive 3D viewer.

## Features

- **144 polyhedra** across eight categories:
  - **Platonic (5)**: tetrahedron, cube, octahedron, dodecahedron, icosahedron
  - **Archimedean (13)**: cuboctahedron, icosidodecahedron, rhombicuboctahedron, rhombicosidodecahedron, truncated tetrahedron / cube / octahedron / cuboctahedron / dodecahedron / icosahedron / icosidodecahedron, snub cube, snub dodecahedron
  - **Catalan (13)**: triakis tetrahedron / octahedron / icosahedron, tetrakis hexahedron, pentakis dodecahedron, rhombic dodecahedron, rhombic triacontahedron, deltoidal icositetrahedron / hexecontahedron, disdyakis dodecahedron / triacontahedron, pentagonal icositetrahedron / hexecontahedron
  - **Deltahedra (5)** — the non-Platonic convex deltahedra: triangular bipyramid, pentagonal bipyramid, snub disphenoid (J84), triaugmented triangular prism (J51), gyroelongated square bipyramid (J17)
  - **Prismatic (10)** — uniform prisms and antiprisms: triangular / pentagonal / hexagonal / octagonal / decagonal prism, square / pentagonal / hexagonal / octagonal / decagonal antiprism
  - **Dipyramidal (8)** — uniform bipyramids and trapezohedra (duals of the Prismatic family): hexagonal / octagonal / decagonal bipyramid, tetragonal / pentagonal / hexagonal / octagonal / decagonal trapezohedron
  - **Toroidal (3)** — genus-1 polyhedra (mazes can loop around the hole): square torus, hexagonal torus, drilled truncated octahedron (a Stewart-toroid-style tunnel)
  - **Johnson (87)** — pyramids, cupolas, rotunda, their bicupola/birotunda joins, elongated/gyroelongated variants and bicupolae, the gyrobifastigium, augmented prisms / dodecahedra / truncated solids, diminished icosahedra, the 12 gyrate/diminished rhombicosidodecahedra, and the 8 sporadic Johnson solids. The UI splits them into eleven sub-lists (pyramids & elongated, cupolas & rotunda, bicupolas & birotunda, elongated cupolas, elongated bicupolae, augmented prisms, augmented dodecahedra, augmented truncated, diminished icosahedra, rhombicosi. mods, sporadic). Members: J1–J11 (except J12, J13), J14–J16, J18–J50, J52–J83, J85–J92. The 5 deltahedron-equivalent Johnsons (J12, J13, J17, J51, J84) appear in the Deltahedra category. Combined coverage of the Johnson family is 92/92.
- **7 face-type grids** (rectangular, triangular, kite, pentagonal, hexagonal, octagonal, decagonal) that compose freely on mixed-face solids
- **3 maze algorithms**: Kruskal, DFS backtracker, Wilson (loop-erased random walk)
- **Warp tunnels**: a straight skewer through the solid, surfacing at the first face it reaches — on toroidal shapes it pierces one wall without crossing the hole
- **Interactive 3D viewer**: rotate, zoom, auto-rotate, and inspect the maze on the surface
- **URL sharing**: any maze configuration is reproducible via URL parameters
- **PDF export**: download unfolded net diagrams (puzzle + answer) for paper craft — nets are guaranteed overlap-free with glue tabs and cut guides, even for toroidal shapes
- **Face pages export**: for large models, an index sheet plus the pieces themselves, every piece at the same scale so they still fit together. Each piece gets its own framed panel with its own locator diagram, and panels are packed several to a sheet wherever they fit. No glue tabs; each edge is labelled with the face it joins, outside the cut line. Print the set bigger (A3, say) and the model scales with it

- **Turning maze** (`/turning/`): a maze on an object that turns, in any of three mechanisms — a stack of rings threaded on a dowel, two identical solids glued at a face and free to turn against each other, or one solid cut open along its own edges into three pieces that turn against one another (five solids offer such a cut; turning one renames it, so a rhombicuboctahedron becomes J37 and a rhombicosidodecahedron J72 and J73). Every way of turning it is a different maze, and the design is searched so that *every one of them is a perfect maze*. Drag a piece to turn it, watch the solution re-route each time it clicks into place, and export the printable pieces as PDF

- **Folding maze** (`/fold/`): a maze on cubes taped into a ring, in any of five objects, every one of which folds round a loop of shapes — four rings of eight cubes (the fidget toy that folds forever, and three more that shut into two cubes and two planks), and a ring of twelve that goes from a **frame with a hole through it** to a solid block, a plank, another plank and back. On that one the same printed pattern has to be a perfect maze on a torus as well as on a sphere. Folded shut, cubes press together and part of the maze goes *inside the object*, so each shape can show a different number of cells — half as much again in one shape as in another, on the twelve-cube frame; one printed design is a perfect maze in every one of them. Left alone it folds from shape to shape by itself, every shape once a round, and asking for one sends it there — an arc at a time, each fold swung the way round that misses the rest of the object; most pairs of shapes are more than one fold apart, so it goes through shapes it cannot be put down in. A maze is named by an object and a seed, as the polyhedral page names one by a solid and a seed, and found in about a second at any ruling on offer — two to ten squares across a face; the first few seeds at each ruling of each object ship with the page so that opening it never waits. The entrance and the exit are each printed on *two* squares, since a ring of cubes buries part of itself and what it buries changes: exactly one of each pair is outside whatever you fold it into

- **Interchange maze** (`/interchange/`): the ring of eight cubes again, with a maze that no one shape can solve. A finger walks the maze in the shape the object is in, and on a *mark* — the start, the goal or a station, and nowhere else — the object may be folded into a neighbouring shape that keeps the mark on show, the finger staying where it is. So where you are is a shape and a square together, and the pattern is printed so that all of those places, with the walks and the folds between them, make **one tree**: there is exactly one way from start to goal, and it crosses shapes. No shape is a perfect maze on its own here — each is several islands, and an island with no mark on it cannot be entered in that shape at all, only reached by way of another. It is walked in six shapes, the four planks and the two cubes; the shapes halfway between are folded through. It comes on two objects: the infinity cube's eight cubes, and the **star cube**, the same ring with every cube cut in half, which shuts into a twelve-pointed star one way and a cube the other. On the star cube every triangle is on show in every shape but the cube, and no square in the star, so the star is folded into only on a triangle and the cube only on a square, three folds apart; its mazes are made so that the way from start to goal walks in both, which takes three folds and three stations at the least. Stations are told apart by symbols — a star, a diamond, a triangle — and not by numbers, since nothing about the maze says in what order they are met, and some of them lead off the route. On the star cube a crescent and a wave stand in for the square and the upright cross, since a triangle's sides cannot tell those from the diamond and the slanted cross. A maze is asked for by how many stations it has (2–12) and how many times the way from start to goal folds (1–5), and is made on the spot, usually in a few milliseconds, because nothing is searched for: sides are opened and marks added only where no loop would close. **Show solution** plays the answer rather than drawing it — the route is traced in one shape with the view brought round to follow the point, the object folds under the point on the mark, and the route goes on in the next shape. **Export cubes PDF** (**Export half cubes PDF** on the star cube) prints it to build, as the folding maze's pattern: a sheet a piece, the square faces 58 mm a side, with the start, the goal and each station's symbol on the cells that carry them, and a first sheet that says how the pieces are taped and how the maze is played — on the star cube, also what each shape has on show, since that decides where a fold can be made. No answer is printed — the way crosses shapes, so it is not a line on any one drawing, and the page plays it

## Demo

- Polyhedra: [https://kakeami.github.io/polyhedral-maze/](https://kakeami.github.io/polyhedral-maze/)
- Turning maze: [https://kakeami.github.io/polyhedral-maze/turning/](https://kakeami.github.io/polyhedral-maze/turning/)
- Folding maze: [https://kakeami.github.io/polyhedral-maze/fold/](https://kakeami.github.io/polyhedral-maze/fold/)
- Interchange maze: [https://kakeami.github.io/polyhedral-maze/interchange/](https://kakeami.github.io/polyhedral-maze/interchange/)

## Development

```bash
npm install          # install dependencies
npm run dev          # start dev server
npm run build        # production build (output: dist/)
npm test             # run vitest
npm run test:watch   # vitest in watch mode
```

## Configuration

All parameters are encoded in the URL query string:

| Parameter | Values | Default |
|-----------|--------|---------|
| `shape` | one of the 144 shape IDs below | `icosahedron` |
| `n` | 2–12 (grid resolution per face edge) | `9` |
| `k` | 1–4 (inter-face passages per shared edge) | `3` |
| `algo` | `kruskal`, `dfs`, `wilson` | `dfs` |
| `seed` | 0–999999 | `42` |
| `warp` | `1` or `0` | `0` |
| `solution` | `1` or `0` (overlay the solution path) | `0` |

### Shape IDs

| Category | IDs |
|----------|-----|
| Platonic | `tetrahedron`, `cube`, `octahedron`, `dodecahedron`, `icosahedron` |
| Archimedean | `cuboctahedron`, `icosidodecahedron`, `rhombicuboctahedron`, `rhombicosidodecahedron`, `truncated-tetrahedron`, `truncated-cube`, `truncated-octahedron`, `truncated-cuboctahedron`, `truncated-dodecahedron`, `truncated-icosahedron`, `truncated-icosidodecahedron`, `snub-cube`, `snub-dodecahedron` |
| Catalan | `triakis-tetrahedron`, `triakis-octahedron`, `tetrakis-hexahedron`, `triakis-icosahedron`, `pentakis-dodecahedron`, `rhombic-dodecahedron`, `rhombic-triacontahedron`, `deltoidal-icositetrahedron`, `deltoidal-hexecontahedron`, `disdyakis-dodecahedron`, `disdyakis-triacontahedron`, `pentagonal-icositetrahedron`, `pentagonal-hexecontahedron` |
| Deltahedra | `triangular-bipyramid`, `pentagonal-bipyramid`, `snub-disphenoid`, `triaugmented-triangular-prism`, `gyroelongated-square-bipyramid` |
| Prismatic | `triangular-prism`, `pentagonal-prism`, `hexagonal-prism`, `octagonal-prism`, `decagonal-prism`, `square-antiprism`, `pentagonal-antiprism`, `hexagonal-antiprism`, `octagonal-antiprism`, `decagonal-antiprism` |
| Dipyramidal | `hexagonal-bipyramid`, `octagonal-bipyramid`, `decagonal-bipyramid`, `tetragonal-trapezohedron`, `pentagonal-trapezohedron`, `hexagonal-trapezohedron`, `octagonal-trapezohedron`, `decagonal-trapezohedron` |
| Toroidal | `square-torus`, `hexagonal-torus`, `drilled-truncated-octahedron` |
| Johnson | `j1`, `j2`, `j3`, `j4`, `j5`, `j6`, `j7`, `j8`, `j9`, `j10`, `j11`, `j14`, `j15`, `j16`, `j18`, `j19`, `j20`, `j21`, `j22`, `j23`, `j24`, `j25`, `j26`, `j27`, `j28`, `j29`, `j30`, `j31`, `j32`, `j33`, `j34`, `j35`, `j36`, `j37`, `j38`, `j39`, `j40`, `j41`, `j42`, `j43`, `j44`, `j45`, `j46`, `j47`, `j48`, `j49`, `j50`, `j52`, `j53`, `j54`, `j55`, `j56`, `j57`, `j58`, `j59`, `j60`, `j61`, `j62`, `j63`, `j64`, `j65`, `j66`, `j67`, `j68`, `j69`, `j70`, `j71`, `j72`, `j73`, `j74`, `j75`, `j76`, `j77`, `j78`, `j79`, `j80`, `j81`, `j82`, `j83`, `j85`, `j86`, `j87`, `j88`, `j89`, `j90`, `j91`, `j92` |

Example: `?shape=snub-dodecahedron&n=3&algo=wilson&seed=7&warp=1`

## Tech stack

Vanilla TypeScript + Vite + Three.js. No UI framework. The math core (`src/core/`) has zero DOM dependencies and is fully unit-tested with Vitest.

## License

Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE).
Non-commercial use (personal, educational, academic, research) is freely permitted.

For commercial licensing inquiries, contact [@kakeami](https://github.com/kakeami).
