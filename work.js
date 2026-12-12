// 每个双语字段依次为中文、英文。featured 项会出现在封面下方。
// 新增作品请给它一个独立的 id，修改旧作品请保留 id。首次发布的日期由发布流程记录。
const workTypes = {
  research: ["研究手记", "Research note"],
  paper: ["论文", "Publication"],
  code: ["开源代码", "Code"],
  data: ["数据集", "Dataset"],
  compass: ["软件原型", "Software prototype"],
};

const works = [
  {
    id: "stereo", type: "research", image: "surface", featured: true,
    title: ["从双目影像重建三维波面", "Reconstructing waves in 3D"],
    brief: ["用两台相机看同一片水面，找出波峰与波谷的高度差。", "What can two cameras tell us about the height of a wave?"],
    paragraphs: [
      ["拍一张浪花的照片，很容易看到它的轮廓。可要回答“这一道浪有多高”，还得把照片上的像素换成真实空间里的距离。",
       "A photograph shows the outline of a breaking wave. To measure its height we also need to translate pixels into distances in space."],
      ["我用两台同步的相机，从略有差别的角度观察同一片水面。如果能在两张画面里找到同一个点，就可以根据它在左右画面中的位置差，结合相机标定结果，估算这个点的三维位置。把许多这样的点放在一起，水面的起伏才显出来。",
       "I use two synchronized cameras to look at the same patch of water from slightly different angles. Matching a point across the two views and using the camera calibration lets me estimate its 3D position. Many such points reveal the shape of the surface."],
      ["最麻烦的是反光。左边相机看到的一小块亮斑，右边相机里也许根本没有。我更关心的是，重建出的波峰能不能在原始画面里找到依据，以及哪些地方应该保留为空缺。",
       "Reflections make this difficult. A bright spot in the left image may be absent from the right. Which reconstructed peaks can I trace back to the original images? Where should I leave gaps?"],
      ["如果想看看一个波面能告诉我们什么，可以从下面的合成高程网格开始。它跳过了图像匹配这一步，让我们直接研究空间起伏和浪向的关系。",
       "The synthetic height grid below skips stereo matching so you can explore how surface shape relates to wave orientation."],
    ],
    related: "sample",
  },
  {
    id: "axis", type: "code", image: "axis", featured: true,
    title: ["浪向轴估计 · Python 示例", "Estimating a wave axis in Python"],
    brief: ["从一帧波面高程出发，用 Python 计算波峰线的法向轴。", "A small Python script estimates the axis perpendicular to the crests."],
    paragraphs: [
      ["顺着一道波峰走，高度变化很小。横穿波峰和波谷，高度变化就明显得多。这段示例沿着这个思路，寻找整片水面上高度变化最强的轴。",
       "Height changes slowly along a crest and rapidly across successive crests and troughs. The script looks for the axis along which the surface changes the most."],
      ["代码用中心差分计算每个内点的坡度，再把梯度外积累加成结构张量，取其主轴。它只使用 Python 3 标准库，独立于手机原型的视频模型。",
       "The script estimates the gradient at each interior point with central differences, adds up the gradient outer products, and finds the principal axis of the resulting structure tensor. It uses only the Python 3 standard library, independently of the mobile video model."],
    ],
    downloads: ["wave_axis.py", "wave_sample.csv"],
  },
  {
    id: "sample", type: "data", image: "buoy", featured: true,
    title: ["合成波面高程数据集", "Synthetic wave height grid"],
    brief: ["用已知方向的规则波样本，检验代码的计算结果。", "A regular wave with a known axis to test the code against."],
    paragraphs: [
      ["这是一个数学生成的单帧波面。把方向轴预设为 40°，就能检查程序是否把横纵坐标、角度起点或顺逆时针弄反了。",
       "This single synthetic frame has a prescribed axis of 40°. Use it to check coordinate ordering, the angle origin, and the direction of rotation."],
      ["网格有 41 × 41 个点，覆盖 4 m × 4 m 的区域，点间距 0.1 m。波长 2 m，振幅 0.08 m。第一行是向右递增的 x 坐标，第一列是向上递增的 y 坐标，其余单元格表示水面高程，单位均为米。",
       "The 41 × 41 grid covers 4 m × 4 m at 0.1 m spacing. Wavelength is 2 m and amplitude is 0.08 m. The top row contains x increasing to the right, the first column contains y increasing upward, and all other cells hold surface elevation. All distances are in metres."],
      ["封面的浮标是插画。这份 CSV 不含外场观测记录。",
       "The buoy is an illustration. The CSV contains only simulated values."],
    ],
    downloads: ["wave_sample.csv", "wave_axis.py"],
  },
  {
    id: "frame", type: "research", image: "coast",
    title: ["一张照片能看出浪往哪儿走吗？", "Can one photo reveal which way a wave travels?"],
    brief: ["从浪峰的纹理到视频的时间信息。", "What changes when we go from a still frame to a video?"],
    paragraphs: [
      ["暂停一段海浪视频，沿着最明显的波峰画一条线。垂直于它的方向有两个。光看这条线，很难知道浪是在往岸上走，还是在往外海走。",
       "Pause a wave video and trace a crest. There are two directions perpendicular to that line. From the line alone it’s hard to tell whether the wave is approaching the shore or moving away."],
      ["我会先把岸线、天空和船只排除在画面之外，再看水面上的纹理能告诉我多少。这个步骤可以减少背景干扰，却没法给一张照片补上时间。",
       "I first exclude shore, sky, and boats to see what the surface texture alone can reveal. This reduces background distractions but can’t add time to a photograph."],
      ["把视频再往前放几帧，看看同一道波峰移到了哪里，才多了一条判断的线索。反光、相机抖动和交叉浪都会增加难度。所以我在手机原型里先用一根双向针显示方向轴，保留两个可能的方向。",
       "Playing a few more frames gives us another clue as the crest moves. Reflections, camera motion and crossing waves complicate the picture. That’s why the prototype keeps both possibilities visible with a double-ended needle."],
    ],
    related: "phone",
  },
  {
    id: "phone", type: "compass", image: "axis",
    title: ["浪向观测软件", "Wave direction software"],
    brief: ["Android 离线原型 · 画面相对方向轴", "Offline Android prototype · image-relative axis"],
    paragraphs: [
      ["在 Android 原型里，可以对准水面，也可以导入一段已有的视频。手机先判断画面中是否有足够的水面，再用连续 20 个采样帧估计方向轴。视频和计算都留在本机。",
       "Point the camera at the water or import a video. The Android prototype checks for enough visible water and uses 20 consecutive sampled frames to estimate the axis. Video and computation stay on the device."],
      ["读数以画面顶部为 0°，向右转到 90°，再转到 180° 就回到了同一条轴。原型按 10° 一档显示，范围是 0° 到 170°。这个间隔只表示显示步长，不能用作测量精度。角度也不对应地理方位。",
       "Angles run clockwise from the top of the image. Right is 90°, and 180° shares the same axis as 0°. The prototype displays 0° through 170° in 10° steps. The step size conveys neither measurement accuracy nor a geographic bearing."],
      ["观测记录可以保存在手机上，再导出 CSV。原型仍在验证中，暂未公开安装包。网页上的指针供手动体验，不调用摄像头，也不运行模型。",
       "Observations can be saved locally and exported to CSV. The prototype is being evaluated and has no public installer yet. The web dial is a manual illustration with no camera or inference."],
    ],
    demo: true,
  },
];
