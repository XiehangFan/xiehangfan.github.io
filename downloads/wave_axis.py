"""从单帧水面高程估计主方向轴。仅作算法演示，与浪向观测软件中的模型无关。

运行 python wave_axis.py [wave_sample.csv]
CSV 第一行是向右递增的 x，第一列是从上到下递减的 y，其余为高程，单位均为米。
示例为合成平面波，振幅 0.08 m，波长 2 m，网格间距 0.1 m。
高程 h = 0.08 cos(π (x sin 40° + y cos 40°))。
本示例代码和配套合成数据可自由使用、修改和分发，不提供担保。
"""

import csv
import math
import sys
from pathlib import Path


def estimate_axis(x, y, h):
    """返回波峰线法向的主轴角。向上为 0°，顺时针计角，范围 [0°, 180°)。"""
    if len(x) < 3 or len(y) < 3 or len(h) != len(y) or any(len(row) != len(x) for row in h):
        raise ValueError("需要至少 3 × 3 个高程值，行列须与坐标对应")
    if any(b <= a for a, b in zip(x, x[1:])) or any(b >= a for a, b in zip(y, y[1:])):
        raise ValueError("坐标须按 x 递增、y 递减排列")

    # 在网格内部做中心差分，累加梯度外积，避免正负坡度相互抵消。
    xx = xy = yy = 0.0
    for i in range(1, len(y) - 1):
        for j in range(1, len(x) - 1):
            gx = (h[i][j + 1] - h[i][j - 1]) / (x[j + 1] - x[j - 1])
            gy = (h[i + 1][j] - h[i - 1][j]) / (y[i + 1] - y[i - 1])
            xx += gx * gx
            xy += gx * gy
            yy += gy * gy

    # 结构张量的主特征向量给出变化最强的轴。单帧无法区分沿轴的两个传播方向。
    if not math.isfinite(xx + yy) or math.hypot(yy - xx, 2 * xy) <= 1e-12 * (xx + yy):
        raise ValueError("数据无效或缺少唯一主轴")
    return (0.5 * math.degrees(math.atan2(2 * xy, yy - xx))) % 180


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("wave_sample.csv")
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.reader(stream)
        x = [float(v) for v in next(reader)[1:]]
        rows = [[float(v) for v in row] for row in reader if row]
    y = [row[0] for row in rows]
    h = [row[1:] for row in rows]
    print(f"主方向轴 {estimate_axis(x, y, h):.2f}°（画面上方为 0°，顺时针，模 180°）")
