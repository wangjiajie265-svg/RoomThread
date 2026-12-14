# RoomThread · 挪一挪

**Which furniture is worth moving first?** Draw a room, put a rectangular sofa at its starting point and mark the destination. RoomThread finds alternative sets of things to clear away, ranks them by how hard you say they are to move and lets you replay each route.

[**Download RoomThread.html**](https://github.com/wangjiajie265-svg/RoomThread/releases/download/v0.1.0/RoomThread.html) · [Mobile screenshot](docs/mobile.png) · [Validation](#validation) · [Source](web/plan.js)

![Overhead apartment plan showing a sofa route around a divider and two alternative ways to clear the room](docs/preview.png)

## 先挪餐边柜，还是先挪脚凳和盆栽？

下载单个 HTML，用新版浏览器打开。所有计算和绘图在本机完成。默认客厅里有两条通道，可以移出一件费力值为 6 的餐边柜走上方，也可以移出一盆绿植和一张脚凳走下方，合计费力值为 3。选中任一方案，点击播放或拖动进度条查看转弯位置。你可以把餐边柜的费力值改为 1，观察推荐如何变化。

1. 点击 **尺寸与布置**。房间和物件尺寸单位为厘米。原点在房间内侧左上角。沙发用中心定位，其他物件用左上角定位。拖动时沙发中心吸附到搜索网格。
2. 设置沙发长、深和单侧余量。选择隔墙或家具，设定费力值。固定物件用 0，能预先移出房间的物件用 1 至 9。这个数字是自己估计的相对代价。
3. 点击 **重新规划路线**。每件物品只计一次代价。可以切换方案、逐个查看关键位置或打印当前方案。无法找到路线时可尝试 5 cm 步长。
4. 点击 **保存方案** 导出 JSON。导入时会按户型重算。页面刷新后不会保留未保存的修改。

本工具只做同一平面内的几何预演。沙发、隔断和其他家具都按矩形包络建模。请实测门扇和门框、净高、转角及搬运人员所需空间。清单中的物品假定已移出房间，不模拟清场过程。示例为合成户型。

## Try it locally

The interface is in Chinese. Open the downloaded HTML in recent Chromium or Edge. Click the route cards to switch corridors. Use **尺寸与布置** for dimensions, **费力值** for effort and **重新规划路线** to recalculate. Drag a furnishing on the canvas to select it. **保存方案** exports editable JSON, **导入户型** reloads it, and **打印** prints the selected plan. Imported paths are ignored and recomputed.

- Coordinates run right and down from the inside top-left wall. The sofa uses a centre and a clockwise angle. Other rectangles use a top-left corner, width and height.
- Walls and fixtures with zero effort stay in place. A positive cost means the item can be taken completely out before the sofa moves. Up to 16 rectangles are supported, of which up to 6 can be movable.
- The result minimizes **total effort on the specified grid**, then the number of items. Effort is user-defined. Paths are simplified for playback. Distance and turning effort are not optimized.
- The sofa has half-turn symmetry. Its footprint at −90° is the same as at 90°. The final facing of the upholstery is not a constraint.

## How the search works

1. Inflate the moving rectangle by the requested margin on all sides. Centres are sampled every 5 or 10 cm with 18 unique orientations 10° apart. A state has eight translation neighbours and two in-place turns.
2. Cache a bit mask of intersecting objects on each visited state and sweep. A single bit identifies an object even if the route crosses its footprint many times. Fixed geometry has a separate bit that no plan can clear.
3. Check reachability with all movable items removed. If that succeeds, visit subsets in cost order and skip supersets of feasible sets. This returns all inclusion-minimal removal sets on the finite graph. Breadth-first searches share the collision cache.
4. Fixed-angle translations are checked by the separating-axis theorem on the convex swept polygon, including an extra axis perpendicular to motion. For simultaneous rotation and translation the maximum displacement from the midpoint is bounded by half the centre travel plus half the angle change in radians times the padded corner radius. Recursively split uncertain intervals up to depth seven. Residual potential collisions block that move.
5. Unwrap the 180° seam and try long shortcuts. Check every resulting segment again. Playback uses the same linear position and angle interpolation.

The grid and conservative rotation bounds can reject narrow feasible moves. A failed search means no route was found under these assumptions. This model excludes lifting, tilting, door swings, floor changes, handholds and movers. Check measurements and clearances on site.

## Validation

The separate [GEOS checker](tests/audit.py) constructs the four corners of the padded box from scratch and tests strict containment in the room and disjointness from all retained obstacles. It samples every segment densely enough that a corner moves at most 5 mm per interval.

| Measurement | Result |
|---|---:|
| Demo rooms plus seeded variations | 3 + 96 |
| Scenes with a route | 79 |
| Returned routes checked | 134 |
| Sampled poses checked | 219,235 |
| Sampled overlaps or boundary contacts | 0 |

Of 62 solvable scenes requiring clearance, 8 had a lower-effort option than the best plan restricted to the fewest objects. Summed effort was 265 vs 281 points. These are synthetic variations on the three included rooms. The audit is a sampled cross-check, not a field trial or a proof that all continuous paths were found.

## Build and reproduce

Zero runtime dependencies. Node 22 and Python 3.12 are sufficient to build and run the unit suite.

```sh
python build.py
node --test tests/plan.test.js
```

Open `dist/RoomThread.html`. The solver also runs in Node.

```js
const {solve} = require("./web/plan");
const layouts = require("./web/examples");
const {plans} = solve(layouts[0]);
console.log(plans.map(({cost, remove, path}) => ({cost, remove, path})));
```

Optional geometric cross-check and offline end-to-end test.

```sh
python -m pip install numpy==2.5.5 shapely==2.2.0
python tests/audit.py
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

## Related work

[RoomScaleLab PIVOT](https://roomscalelab.com/tools/pivot-simulator/) explores corner clearance. [Furniture Fit Lab](https://furniture.lb-product.com/methodology) models three-dimensional furniture movement. The idea of finding obstacles to remove is studied in [minimum constraint removal](https://ojs.aaai.org/index.php/AAAI/article/download/12100/11959). RoomThread's specific focus is choosing between priced, once-per-item clearance alternatives in an editable 2D room and checking the complete motion between poses.

Code and procedural illustrations are [MIT licensed](LICENSE).
