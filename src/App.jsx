import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import Grainient from "./Grainient";
import BorderGlow from "./BorderGlow";
import SpotlightCard from "./SpotlightCard";
import SpecularButton from "./SpecularButton";
import GooeyNav from "./GooeyNav";
import TiltedCard from "./TiltedCard";
import CardSwap, { Card } from "./CardSwap";
import Starfield from "./Starfield";
import { ArcaneSigil, ArcaneCardDecor, RuneShower } from "./ArcaneSigil";
import { initPortfolioAnimations } from "./animations";

// 重资源 / 首屏外组件按需加载：减小首屏主包体积，避免阻塞首屏渲染
const ArcaneWhales = lazy(() => import("./ArcaneWhales"));
const LiquidEther = lazy(() => import("./LiquidEther"));
const Threads = lazy(() => import("./Threads"));
const ArcaneTome = lazy(() => import("./ArcaneTome"));
const PosterConveyor = lazy(() => import("./PosterConveyor"));
const SlingButton = lazy(() => import("./SlingButton"));

const projects = [
  {
    id: "last-tram",
    number: "01",
    title: "末班车",
    english: "THE LAST TRAM",
    category: "AI SHORT FILM",
    year: "2026.10",
    image: "/media/project-last-tram.webp",
    video: "/media/project-last-tram-preview.mp4",
    poster: "/media/project-last-tram-poster.webp",
    film: "/media/last-tram-film.mp4",
    summary:
      "独立完成从剧本、分镜、视觉生成到剪辑交付的全流程 AI 短片。以双时空交错的叙事，连接 1930 年代青年战士与当代都市女性。",
    metrics: ["03′40″", "65 SHOTS", "1080P / 30FPS"],
    tools: "LIBTV / CHATGPT / 剪映专业版",
    highlights: [
      "完成约 65 镜分镜设计，并围绕角色一致性、镜头连续性和双时空场景搭建 AI 视频工作流。",
      "对生成镜头进行筛选、补镜与问题修正，并通过多轨剪辑完成节奏、转场、字幕与声音整合。",
      "以冷峻夜景到黎明暖光的色彩推进，完成跨时空相遇的情绪与叙事落点。",
    ],
  },
  {
    id: "xiban",
    number: "02",
    title: "洗班",
    english: "WASH IT OFF",
    category: "AI ANIMATED SHORT",
    year: "2026.12",
    image: "/media/project-xiban.webp",
    video: "/media/project-xiban-preview.mp4",
    poster: "/media/project-xiban-poster.webp",
    film: "/media/xiban-film.mp4",
    summary:
      "黄昏下班回到家，手机接连涌入的工作短信让他慌了神，匆忙冲进浴室，却在泡沫海浪、橡皮鸭与漫天泡泡里经历了一场荒诞又尽兴的奇幻冒险。洗完后回到床上，安稳睡去。",
    metrics: ["00′45″", "LIBTV", "AI ANIMATED"],
    tools: "LIBTV / DEEPSEEK",
    highlights: [
      "45 秒奇幻短片，把普通浴室转场成泡沫海洋：海浪、橡皮鸭、冲浪与泡泡构成一场释放压力的超现实冒险。",
      "使用 LibTV 完成画面生成与制作，由 DeepSeek 辅助生成剧本与分镜，独立完成从概念到成片的全流程。",
      "以手绘水彩质感呈现暖黄浴室与青绿海浪的强烈对比，在荒诞喜剧里收束回下班后的安稳睡眠。",
    ],
  },
  {
    id: "ayan",
    number: "03",
    title: "吼山怪 · 阿岩",
    english: "A-YAN / CHARACTER IP",
    category: "CHARACTER IP & VISUAL SYSTEM",
    year: "2026",
    image: "/media/project-ayan-cover.webp",
    summary:
      "以民间年画、青绿山水与山村市井为灵感，建立具有低饱和矿物色与东方志怪质感的角色 IP 视觉系统。",
    metrics: ["03 BOARDS", "16 EXPRESSIONS", "16 MERCH ITEMS"],
    tools: "CHATGPT / TAPNOW / DOUBAO",
    boards: [
      {
        src: "/media/ayan-board-01.webp",
        label: "角色设定 · 世界观",
        english: "CHARACTER SYSTEM",
        alt: "吼山怪阿岩角色设定展板，包含主视觉、三视图、灵感采风、配色与表情延展",
      },
      {
        src: "/media/ayan-board-02.webp",
        label: "场景海报 · 动作延展",
        english: "SCENES & ACTIONS",
        alt: "吼山怪阿岩场景海报展板，包含五站海报与六组动作延展",
      },
      {
        src: "/media/ayan-board-03.webp",
        label: "文创周边 · IP 应用",
        english: "MERCHANDISE",
        alt: "吼山怪阿岩文创周边展板，包含帆布包、马克杯、手机壳、徽章与贴纸",
      },
    ],
    highlights: [
      "完成角色三视图、16 款表情、6 组动作、5 站场景海报、16 款文创周边与 3 页展板。",
      "统一角色、场景与周边视觉，让角色母版能够延展到不同内容与应用场景。",
      "结合 ChatGPT 打磨世界观与提示词，并通过 TapNow、豆包沉淀可复用的 AI 视觉生产流程。",
    ],
  },
];

const productPosters = [
  {
    name: "MIRAGE 幻影",
    product: "丝绒哑光唇釉 · 赤茶",
    en: "MIRAGE · VELVET LIP GLAZE",
    src: "/media/product-mirage-poster.webp",
    alt: "MIRAGE 幻影丝绒哑光唇釉产品海报，赤茶色唇釉与一抹红棕色刷痕",
  },
  {
    name: "白露 WHITE DEW",
    product: "白茶与鼠尾草淡香水",
    en: "WHITE DEW · EAU DE PARFUM",
    src: "/media/product-bailu-poster.webp",
    alt: "白露 WHITE DEW 白茶与鼠尾草淡香水产品海报，清晨窗边的香水瓶与无花果",
  },
  {
    name: "TYPELAB 68",
    product: "三模机械键盘",
    en: "TYPELAB 68 · MECHANICAL KEYBOARD",
    src: "/media/product-typelab-poster.webp",
    alt: "TYPELAB 68 三模机械键盘产品海报，浅紫色桌面上的客制化键盘",
  },
  {
    name: "NOCT 01",
    product: "便携投影仪",
    en: "NOCT 01 · PORTABLE PROJECTOR",
    src: "/media/product-noct-poster.webp",
    alt: "NOCT 01 便携投影仪产品海报，夜晚卧室中投出电影光影的投影仪",
  },
  {
    name: "森屿 MORI",
    product: "无花果与雨淡香水",
    en: "MORI · EAU DE PARFUM",
    src: "/media/product-mori-poster.webp",
    alt: "森屿 MORI 无花果与雨淡香水产品海报，绿意窗边的香水瓶与无花果",
  },
  {
    name: "纸鸢 KITE",
    product: "轻量无线鼠标",
    en: "KITE · WIRELESS MOUSE",
    src: "/media/product-kite-poster.webp",
    alt: "纸鸢 KITE 轻量无线鼠标产品海报，浅色桌面上的白色无线鼠标与咖啡",
  },
];

const capabilities = [
  {
    number: "01",
    title: "AI 影像制作",
    english: "AIGC VIDEO",
    note: "生成链路",
    body: "LibTV 节点式生成、文生视频与图生视频，围绕角色一致性、镜头连续性、场景控制和镜头筛选搭建完整流程。",
    tags: ["LIBTV", "CHATGPT", "AI WORKFLOW"],
  },
  {
    number: "02",
    title: "视觉与品牌系统",
    english: "VISUAL IDENTITY",
    note: "视觉规范",
    body: "从概念、视觉规范到场景物料与展板，建立可延展的统一语言，让风格在多种媒介中保持一致。",
    tags: ["ART DIRECTION", "LAYOUT", "SYSTEM"],
  },
  {
    number: "03",
    title: "角色 IP 设计",
    english: "CHARACTER IP",
    note: "角色母版",
    body: "覆盖角色三视图、表情与动作延展、场景海报和文创周边，兼顾角色辨识度与商业应用。",
    tags: ["CHARACTER", "IP", "ILLUSTRATION"],
  },
  {
    number: "04",
    title: "后期与动态包装",
    english: "POST & MOTION",
    note: "节奏结构",
    body: "用剪辑、节奏、转场、字幕与声音完成叙事收束；熟悉剪映专业版、Photoshop 与 After Effects 的视觉精修。",
    tags: ["剪映专业版", "AFTER EFFECTS", "PHOTOSHOP"],
  },
];

function ArrowUpRight({ size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 19 19 5M8 5h11v11" />
    </svg>
  );
}

function CapabilityDiagram({ index }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="319" height="179" stroke="currentColor" strokeOpacity="0.16" />
        <path
          d="M55 42C102 42 106 90 158 90M55 138C102 138 106 90 158 90M158 90C210 90 210 40 262 40M158 90C210 90 210 140 262 140"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />
        <circle cx="55" cy="42" r="11" stroke="currentColor" strokeOpacity="0.6" />
        <circle cx="55" cy="138" r="11" stroke="currentColor" strokeOpacity="0.6" />
        <circle cx="158" cy="90" r="20" stroke="currentColor" strokeOpacity="0.7" />
        <circle cx="262" cy="40" r="11" stroke="currentColor" strokeOpacity="0.6" />
        <circle cx="262" cy="140" r="11" stroke="currentColor" strokeOpacity="0.6" />
        <circle cx="158" cy="90" r="3" fill="currentColor" />
        <path d="M158 70V54M158 110v16" stroke="currentColor" strokeOpacity="0.3" strokeDasharray="2 3" />
        <text x="43" y="24">TEXT</text>
        <text x="37" y="166">IMAGE</text>
        <text x="140" y="62">NODE</text>
        <text x="248" y="22">SHOT</text>
        <text x="248" y="168">EDIT</text>
        <text x="168" y="50">CONSISTENCY</text>
        <text x="168" y="140">SELECT</text>
      </svg>
    );
  }

  if (index === 1) {
    return (
      <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="319" height="179" stroke="currentColor" strokeOpacity="0.16" />
        <g stroke="currentColor" strokeOpacity="0.24" strokeWidth="0.8">
          <rect x="40" y="26" width="240" height="126" />
          <path d="M40 63h240M40 100h240M40 137h240M88 26v126M136 26v126M184 26v126M232 26v126" />
          <path d="M30 26h-8M30 100h-8M30 152h-8" />
        </g>
        <rect x="136" y="26" width="48" height="126" fill="currentColor" fillOpacity="0.07" />
        <path d="M136 26v126M184 26v126" stroke="currentColor" strokeOpacity="0.55" />
        <rect x="40" y="137" width="30" height="15" fill="currentColor" fillOpacity="0.38" />
        <rect x="74" y="137" width="30" height="15" fill="currentColor" fillOpacity="0.22" />
        <rect x="108" y="137" width="30" height="15" fill="currentColor" fillOpacity="0.11" />
        <text x="192" y="21">TYPE</text>
        <text x="252" y="134">SPEC</text>
        <text x="40" y="170">MODULE / 12 COL</text>
        <text x="244" y="21">02 — IDENTITY</text>
      </svg>
    );
  }

  if (index === 2) {
    return (
      <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="319" height="179" stroke="currentColor" strokeOpacity="0.16" />
        <circle cx="112" cy="52" r="24" stroke="currentColor" strokeOpacity="0.65" />
        <path
          d="M112 76v42M86 94h52M112 118l-16 34M112 118l16 34"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="0.9"
        />
        <path
          d="M112 18v-8M112 28v10M88 52H76M136 52h12M72 160h80"
          stroke="currentColor"
          strokeOpacity="0.3"
          strokeDasharray="2 3"
        />
        <circle cx="228" cy="40" r="11" stroke="currentColor" strokeOpacity="0.4" />
        <circle cx="228" cy="40" r="4" fill="currentColor" fillOpacity="0.75" />
        <path
          d="M228 51v22M214 64h28M228 73v28M228 101l-9 26M228 101l9 26"
          stroke="currentColor"
          strokeOpacity="0.35"
        />
        <text x="130" y="50">TURNAROUND</text>
        <text x="198" y="26">EXPR</text>
        <text x="72" y="172">PROPORTION / 1 : 2.6</text>
        <text x="246" y="172">03 — MASTER</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 180" fill="none" aria-hidden="true">
      <rect x="0.5" y="0.5" width="319" height="179" stroke="currentColor" strokeOpacity="0.16" />
      <g stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.7">
        <path d="M22 34h276M22 64h276M22 94h276M22 124h276M22 154h276" />
        <path d="M82 24v142M142 24v142M202 24v142M262 24v142" strokeDasharray="2 4" />
      </g>
      <rect x="22" y="28" width="96" height="6" fill="currentColor" fillOpacity="0.42" />
      <rect x="96" y="40" width="78" height="6" fill="currentColor" fillOpacity="0.2" />
      <rect x="22" y="58" width="58" height="6" fill="currentColor" fillOpacity="0.3" />
      <rect x="86" y="70" width="128" height="6" fill="currentColor" fillOpacity="0.15" />
      <path d="M26 88h64v22H26zM98 88h88v22H98zM194 88h78v22h-78z" stroke="currentColor" strokeOpacity="0.3" />
      <path
        d="M24 128c15-22 21 14 36-8s18 4 32-14 20 18 34-4 18 8 32-12 20 16 34-6 18 4 32-10"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="0.9"
      />
      <path d="M204 20v128" stroke="currentColor" strokeOpacity="0.85" />
      <path d="M199 20h10" stroke="currentColor" strokeOpacity="0.85" />
      <text x="210" y="26">PLAYHEAD</text>
      <text x="22" y="18">V1</text>
      <text x="22" y="52">A1</text>
      <text x="22" y="120">MIX</text>
      <text x="238" y="172">04 — TIMELINE</text>
    </svg>
  );
}

function ArrowDown({ size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 4v16M5.5 13.5 12 20l6.5-6.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <path d="m5 5 14 14M19 5 5 19" />
    </svg>
  );
}

function MenuIcon({ open }) {
  return (
    <span className={`menu-icon ${open ? "is-open" : ""}`} aria-hidden="true">
      <span />
      <span />
    </span>
  );
}

function SectionLabel({ index, label, note, chapter }) {
  return (
    <div className="section-label" data-reveal>
      <div className="section-label__index">
        <span className="section-label__star">✦</span>
        <span>{index}</span>
        <i />
        <span>{label}</span>
        {chapter ? <em className="section-label__chapter">{chapter}</em> : null}
      </div>
      {note ? <p>{note}</p> : null}
    </div>
  );
}

function ProjectCover({ project, armed = false, shouldPlay = false }) {
  const videoRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    video.muted = true;
    video.defaultMuted = true;

    const markReady = () => setVideoReady(true);
    if (video.readyState >= 2) markReady();
    video.addEventListener("loadeddata", markReady);
    video.addEventListener("canplay", markReady);
    return () => {
      video.removeEventListener("loadeddata", markReady);
      video.removeEventListener("canplay", markReady);
    };
  }, [project.video]);

  // 进入作品区附近后才升级为完整预加载，避免首屏浪费流量
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !armed || video.preload === "auto") return;
    video.preload = "auto";
    video.load();
  }, [armed, project.video]);

  // 在切换动画完全停稳、卡片处于前台且位于视口内时才播放，避免动画中解码造成掉帧
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (shouldPlay) {
      const attempt = video.play();
      if (attempt) attempt.catch(() => {});
    } else {
      video.pause();
    }
  }, [shouldPlay, project.video]);

  if (project.video) {
    return (
      <span className={`project__media ${videoReady ? "is-video-ready" : ""}`}>
        <img
          className="project__poster"
          src={project.image}
          alt=""
          aria-hidden="true"
          draggable="false"
          loading="lazy"
          decoding="async"
        />
        <video
          ref={videoRef}
          className="project__video"
          src={project.video}
          poster={project.poster}
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
          aria-hidden="true"
        />
      </span>
    );
  }

  return <img src={project.image} alt={`${project.title}项目主视觉`} loading="lazy" decoding="async" />;
}

function WorkStack({ projects, onOpen, paused = false }) {
  const rootRef = useRef(null);
  const swapRef = useRef(null);
  const captionTimer = useRef(null);
  const frontRef = useRef(0);
  const [size, setSize] = useState({ width: 1100, height: 640, distance: 56, vertical: 26 });
  const [activeIndex, setActiveIndex] = useState(0);
  const [captionIndex, setCaptionIndex] = useState(0);
  const [captionVisible, setCaptionVisible] = useState(true);
  const [settled, setSettled] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [nearView, setNearView] = useState(false);
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => () => window.clearTimeout(captionTimer.current), []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    const measure = () => {
      const containerWidth = el.clientWidth;
      const narrow = window.matchMedia("(max-width: 768px)").matches;
      const distance = narrow ? 12 : 56;
      const vertical = narrow ? 10 : 26;
      const width = Math.max(240, Math.min(1160, containerWidth - distance - 16));
      const height = Math.round(width / (narrow ? 1.36 : 1.72));
      setSize((prev) =>
        Math.abs(prev.width - width) < 2 && prev.height === height && prev.distance === distance && prev.vertical === vertical
          ? prev
          : { width, height, distance, vertical },
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;

    // 提前 240px 预加载视频；真正进入视口后才允许播放与自动切换联动
    const preloadObserver = new IntersectionObserver(
      (entries) => setNearView(Boolean(entries[entries.length - 1]?.isIntersecting)),
      { rootMargin: "240px 0px", threshold: 0 },
    );
    const viewObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        setInView(Boolean(entry?.isIntersecting) && (entry?.intersectionRatio ?? 0) >= 0.15);
      },
      { threshold: [0, 0.15, 0.4, 0.75] },
    );
    preloadObserver.observe(el);
    viewObserver.observe(el);

    const onVisibility = () => setPageVisible(!document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      preloadObserver.disconnect();
      viewObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleChange = (index) => {
    frontRef.current = index;
    setActiveIndex(index);
    setSettled(false);
    setCaptionVisible(false);
    window.clearTimeout(captionTimer.current);
    captionTimer.current = window.setTimeout(() => {
      setCaptionIndex(index);
      setCaptionVisible(true);
    }, 170);
  };

  const handleSettle = () => setSettled(true);

  const handleCardClick = (index) => {
    if (index === frontRef.current) onOpen(projects[index]);
  };

  const goTo = (index) => {
    if (index === activeIndex) return;
    swapRef.current?.next();
  };

  const captionProject = projects[captionIndex];

  return (
    <div className="work-stack" data-reveal>
      <div className="work-stack__stage" ref={rootRef}>
        <CardSwap
          ref={swapRef}
          className="work-stack__swap"
          width={size.width}
          height={size.height}
          cardDistance={size.distance}
          verticalDistance={size.vertical}
          depth={90}
          skewAmount={4}
          visibleCards={2}
          delay={4600}
          autoplay={!paused}
          paused={paused}
          pauseOnHover
          draggable
          speed={1.15}
          bounce={0.42}
          parallax={0.4}
          hoverSpread={0.08}
          dim={0.62}
          cardRadius={20}
          intro
          theme="dark"
          onChange={handleChange}
          onSettle={handleSettle}
          onDragChange={setDragging}
          onCardClick={handleCardClick}
        >
          {projects.map((project, index) => {
            const isFront = index === activeIndex;
            const shouldPlay = isFront && settled && inView && pageVisible && !paused && !dragging;
            return (
              <Card key={project.id} customClass="work-stack__card">
                <button
                  type="button"
                  className="project__visual"
                  aria-label={isFront ? `查看${project.title}项目详情` : `切换到${project.title}`}
                >
                  <ProjectCover project={project} armed={nearView} shouldPlay={shouldPlay} />
                  <ArcaneCardDecor className="arcane-card-decor--media" rune={null} />
                  <span className="project__index">P.{project.number}</span>
                  <span className="project__year">{project.year}</span>
                  <span className="project__overlay-title">
                    <small>{project.category}</small>
                    <strong>{project.title}</strong>
                    <em>{project.english}</em>
                  </span>
                  <span className="project__open">
                    {project.film ? "WATCH FILM" : "VIEW CASE"}
                    <ArrowUpRight />
                  </span>
                </button>
              </Card>
            );
          })}
        </CardSwap>
      </div>

      <div className="work-stack__controls">
        <div className="work-stack__nav">
          <button type="button" className="work-stack__arrow" onClick={() => swapRef.current?.prev()} aria-label="上一部作品">
            <span aria-hidden="true">←</span>
          </button>
          <span className="work-stack__count">
            <strong>0{activeIndex + 1}</strong>
            <i>/</i>0{projects.length}
          </span>
          <button type="button" className="work-stack__arrow" onClick={() => swapRef.current?.next()} aria-label="下一部作品">
            <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="work-stack__dots" role="tablist" aria-label="切换作品">
          {projects.map((project, index) => (
            <button
              key={project.id}
              type="button"
              role="tab"
              className={index === activeIndex ? "is-active" : ""}
              aria-selected={index === activeIndex}
              aria-label={project.title}
              onClick={() => goTo(index)}
            >
              <span />
            </button>
          ))}
        </div>
      </div>

      <div className={`project__caption work-stack__caption ${captionVisible ? "" : "is-switching"}`} aria-live="polite">
        <div>
          <span>{captionProject.category}</span>
          <h3>{captionProject.title}</h3>
          <em>{captionProject.english}</em>
        </div>
        <p>{captionProject.summary}</p>
        <div className="project__metrics">
          {captionProject.metrics.map((metric) => (
            <span key={metric}>{metric}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
function ProjectModal({ project, onClose }) {
  useEffect(() => {
    if (!project) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("modal-open");
    };
  }, [onClose, project]);

  if (!project) return null;

  return (
    <div className="project-modal" role="presentation" onMouseDown={onClose}>
      <section
        className="project-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="project-modal__bar">
          <span>
            PROJECT / {project.number} — {project.year}
          </span>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭项目详情">
            <CloseIcon />
          </button>
        </div>
        <div className={`project-modal__media ${project.film ? "is-film" : ""}`}>
          {project.film ? (
            <video
              className="project-modal__video"
              src={project.film}
              poster={project.poster}
              autoPlay
              controls
              playsInline
              preload="metadata"
              aria-label={`${project.title}完整短片`}
            />
          ) : (
            <img src={project.image} alt={`${project.title}项目主视觉`} decoding="async" />
          )}
        </div>
        <div className="project-modal__content">
          <div className="project-modal__heading">
            <p>{project.category}</p>
            <h2 id="project-modal-title">{project.title}</h2>
            <span>{project.english}</span>
          </div>
          <div className="project-modal__details">
            <p className="project-modal__summary">{project.summary}</p>
            <ul>
              {project.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="project-modal__meta">
              <span>{project.tools}</span>
              <span>{project.metrics.join(" / ")}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const NAV_ITEMS = [
  { label: "首页", href: "#top" },
  { label: "关于", href: "#about" },
  { label: "作品", href: "#work" },
  { label: "能力", href: "#capabilities" },
  { label: "联系", href: "#contact" },
];

const NAV_HASHES = NAV_ITEMS.map((item) => item.href);

function App() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [time, setTime] = useState("");
  const [ambientReady, setAmbientReady] = useState(false);
  const [navActive, setNavActive] = useState(() => {
    const index = NAV_HASHES.indexOf(window.location.hash);
    return index >= 0 ? index : 0;
  });
  const heroVideoRef = useRef(null);

  useEffect(() => {
    let idleId;
    let timerId;
    const mountAmbient = () => setAmbientReady(true);
    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(mountAmbient, { timeout: 1800 });
    } else {
      timerId = window.setTimeout(mountAmbient, 500);
    }
    return () => {
      if (idleId) window.cancelIdleCallback?.(idleId);
      if (timerId) window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.1 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const year = useMemo(() => new Date().getFullYear(), []);

  const scrollToSection = (href) => {
    const target = document.querySelector(href);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    if (window.history.replaceState) {
      window.history.replaceState(null, "", href);
    }
  };

  const closeAndScroll = (href) => {
    closeMenu();
    scrollToSection(href);
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 36);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const anchors = NAV_HASHES.map((hash) => document.querySelector(hash)).filter(Boolean);
    if (!anchors.length) return undefined;

    const updateActive = () => {
      const line = window.scrollY + window.innerHeight * 0.35;
      let current = 0;
      anchors.forEach((anchor, index) => {
        const top = anchor.getBoundingClientRect().top + window.scrollY;
        if (top <= line) current = index;
      });
      setNavActive(current);
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return undefined;

    let cancelled = false;
    const scrollToHash = () => {
      if (cancelled) return;
      const target = document.querySelector(hash);
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY;
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, Math.max(0, top));
      root.style.scrollBehavior = previousBehavior;
    };

    const frame = window.requestAnimationFrame(scrollToHash);
    const loadListener = () => window.requestAnimationFrame(scrollToHash);
    if (document.readyState === "complete") {
      window.requestAnimationFrame(scrollToHash);
    } else {
      window.addEventListener("load", loadListener, { once: true });
    }
    document.fonts?.ready.then(scrollToHash);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.removeEventListener("load", loadListener);
    };
  }, []);

  useEffect(() => {
    const tick = () => {
      const value = new Intl.DateTimeFormat("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZone: "Asia/Shanghai",
      }).format(new Date());
      setTime(value);
    };
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const cleanup = initPortfolioAnimations();
    return cleanup;
  }, []);

  const closeMenu = () => setMenuOpen(false);

  const copyEmail = async () => {
    const email = "2265410431@qq.com";

    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }

    setEmailCopied(true);
  };

  const copyPhone = async () => {
    const phone = "15177924409";

    try {
      await navigator.clipboard.writeText(phone);
    } catch {
      const field = document.createElement("textarea");
      field.value = phone;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }

    setPhoneCopied(true);
  };

  useEffect(() => {
    if (!emailCopied) return undefined;
    const timer = window.setTimeout(() => setEmailCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [emailCopied]);

  useEffect(() => {
    if (!phoneCopied) return undefined;
    const timer = window.setTimeout(() => setPhoneCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [phoneCopied]);

  return (
    <div className="site-shell">
      <header className={`nav-wrap ${scrolled ? "is-scrolled" : ""} ${menuOpen ? "menu-is-open" : ""}`}>
        <div className="nav-ether" aria-hidden="true">
          {(scrolled || menuOpen) && (
            <Suspense fallback={null}>
              <LiquidEther
                colors={["#0a0d12", "#243a4a", "#9db8d2"]}
                intensity={1}
                mouseForce={22}
                cursorSize={110}
                persistence={0.8}
                resolution={0.5}
                clickBurst={false}
                autoDemo
                autoSpeed={0.6}
                autoIntensity={2.4}
                intro
              />
            </Suspense>
          )}
        </div>
        <nav className="nav container" aria-label="主导航">
          <a className="brand" href="#top" onClick={closeMenu} aria-label="回到首页">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 48 48" focusable="false">
                <circle className="brand__mark-ring" cx="24" cy="24" r="22.2" />
                <circle className="brand__mark-ticks" cx="24" cy="24" r="17.2" />
                <path
                  className="brand__mark-star"
                  d="M24 5.2 26.5 21.5 42.8 24 26.5 26.5 24 42.8 21.5 26.5 5.2 24 21.5 21.5Z"
                />
                <circle className="brand__mark-core" cx="24" cy="24" r="9.6" />
              </svg>
              <span className="brand__mark-text">LZ</span>
            </span>
            <span className="brand__text">
              廖振宁
              <small>VISUAL DESIGNER</small>
            </span>
          </a>

          <div className="nav-links">
            <GooeyNav
              items={NAV_ITEMS}
              activeIndex={navActive}
              onChange={(index) => setNavActive(index)}
              onNavigate={scrollToSection}
              theme="dark"
              size="md"
              frame
              color="#e2c27f"
              activeTextColor="#111827"
              colors={["#ecd6a8", "#9db8d2", "#d8b878"]}
              particleCount={9}
              spread={28}
              gooeyness={0.5}
              wobble={0.5}
              hoverEffect
              style={{
                "--gn-frame": "rgba(8, 14, 27, 0.86)",
                "--gn-frame-edge": "rgba(216, 184, 134, 0.44)",
                "--gn-frame-highlight": "rgba(236, 214, 168, 0.36)",
                "--gn-ink": "#f3eee3",
                "--gn-muted": "rgba(208, 220, 236, 0.72)"
              }}
            />
          </div>

          <button
            type="button"
            className={`nav-contact ${emailCopied ? "is-copied" : ""}`}
            onClick={copyEmail}
            aria-label="复制邮箱 2265410431@qq.com"
          >
            <span aria-live="polite">{emailCopied ? "邮箱已复制" : "一起合作"}</span>
            <ArrowUpRight size={16} />
          </button>

          <button
            type="button"
            className="menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span className="sr-only">{menuOpen ? "关闭菜单" : "打开菜单"}</span>
            <MenuIcon open={menuOpen} />
          </button>
        </nav>

        <div id="mobile-menu" className={`mobile-menu ${menuOpen ? "is-open" : ""}`}>
          <div className="mobile-menu__links">
            <a href="#top" onClick={() => closeAndScroll("#top")}>
              <span>01</span>首页
            </a>
            <a href="#about" onClick={() => closeAndScroll("#about")}>
              <span>02</span>关于
            </a>
            <a href="#work" onClick={() => closeAndScroll("#work")}>
              <span>03</span>作品
            </a>
            <a href="#capabilities" onClick={() => closeAndScroll("#capabilities")}>
              <span>04</span>能力
            </a>
            <a href="#contact" onClick={() => closeAndScroll("#contact")}>
              <span>05</span>联系
            </a>
          </div>
          <div className="mobile-menu__footer">
            <a href="mailto:2265410431@qq.com">2265410431@qq.com</a>
            <span>CHINA · {time} CST</span>
          </div>
        </div>
      </header>

      <main id="top">
        <div className="site-background" aria-hidden="true">
          <div className="site-nebula site-nebula--one" />
          <div className="site-nebula site-nebula--two" />
          <Grainient
            colors={["#03050c", "#060b17", "#0d1b2e", "#1b304a", "#434a63"]}
            angle={0}
            flow={0.85}
            silk={0.32}
            grainAmount={0.045}
            speed={0.35}
            saturation={0.72}
            contrast={0.94}
            interactive={false}
            clickSwirl={false}
            dpr={1}
          />
          <Starfield />
          <Suspense fallback={null}>{ambientReady && <ArcaneWhales />}</Suspense>
          <div className="site-vignette" />
        </div>
        <section className="hero">
          <video
            ref={heroVideoRef}
            className="hero__video"
            autoPlay
            muted
            loop
            playsInline
            poster="/media/hero-poster.webp"
            preload="metadata"
            aria-hidden="true"
          >
            <source src="/media/hero-loop.mp4" type="video/mp4" />
          </video>
          <div className="hero__wash" aria-hidden="true" />
          <div className="hero__grid container" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="hero__cosmos" aria-hidden="true">
            <div className="hero__moon" />
            <div className="hero__beam" />
            <Starfield density={0.68} className="starfield--hero" />
            <div className="hero__sigil hero__sigil--outer">
              <ArcaneSigil />
            </div>
            <div className="hero__sigil hero__sigil--inner">
              <ArcaneSigil />
            </div>
          </div>
          <RuneShower variant="hero" />

          <div className="hero__content container">
            <div className="hero__eyebrow">
              <span>✦ PORTFOLIO / 2026 · ARCANE ARCHIVE</span>
              <span>CHINA · AVAILABLE FOR COLLABORATION</span>
            </div>

            <div className="hero__headline">
              <div className="hero__intro">
                <span className="hero__intro-name">廖振宁</span>
                <span className="hero__intro-role">视觉设计师 / AI 设计师 / 品牌设计师</span>
              </div>
              <h1>
                <span className="hero-line hero-line--accent">
                  <span>FORM</span>
                </span>
                <span className="hero-line">
                  <span>FEELING FUTURE.</span>
                </span>
              </h1>
              <p className="hero__script">Imagine it into reality</p>
              <div className="hero__stamp">
                <span className="status-dot" />
                <span>OPEN FOR 2027 PROJECTS</span>
              </div>
              <p className="hero__lead">
                用视觉，把想象变成可被感受的现实。
              </p>
              <div className="hero__actions">
                <a className="hero__action hero__action--solid" href="#work">
                  查看作品
                  <ArrowUpRight size={15} />
                </a>
                <a className="hero__action" href="#contact">
                  联系我
                </a>
              </div>
            </div>

            <div className="hero__foot">
              <div className="hero__chapter">
                <span>CHAPTER I</span>
                <i />
                <span>序章 · 星夜启程</span>
              </div>
              <a className="hero__scroll" href="#about">
                <span>向下探索</span>
                <span className="hero__scroll-icon">
                  <ArrowDown size={16} />
                </span>
              </a>
            </div>
          </div>

          <div className="hero__side-note" aria-hidden="true">
            <span>ARCANE ARCHIVE</span>
            <i />
            <span>VOL. 01 — 2026</span>
          </div>
        </section>

        <section className="section about">
          <div className="section-decor section-decor--about" aria-hidden="true">
            <ArcaneSigil />
          </div>
          <RuneShower variant="about" />
          <div className="container">
            <div id="about" className="section-anchor" aria-hidden="true" />
            <SectionLabel index="01" label="PROFILE" chapter="第一章 · 星图初启" note="DESIGNING BETWEEN CRAFT, CULTURE & COMPUTE" />

            <div className="about__grid">
              <div className="about__portrait" data-reveal>
                <div className="about__portrait-orbit" aria-hidden="true">
                  <ArcaneSigil />
                </div>
                <TiltedCard
                  className="about__portrait-tilt"
                  containerWidth="100%"
                  containerHeight="100%"
                  imageWidth="100%"
                  imageHeight="100%"
                  rotateAmplitude={8}
                  scaleOnHover={1.03}
                  glare={0.4}
                  shadow={0.5}
                  radius={18}
                  smoothness={0.6}
                  intro
                >
                  <div className="about__portrait-frame">
                    <img src="/media/liao-portrait.webp" alt="廖振宁肖像" loading="lazy" decoding="async" />
                    <span className="about__portrait-scan" aria-hidden="true" />
                  </div>
                </TiltedCard>
                <div className="about__portrait-meta">
                  <span>LIAO ZHENNING</span>
                  <span>DIGITAL MEDIA ART / 2027</span>
                </div>
              </div>

              <div className="about__content">
                <h2 className="about__statement" data-reveal>
                  <span className="reveal-line">
                    <span>把策略、审美与技术，</span>
                  </span>
                  <span className="reveal-line">
                    <span>编织成一套</span>
                  </span>
                  <span className="reveal-line">
                    <em>会呼吸的视觉系统。</em>
                  </span>
                </h2>

                <div className="about__summary" data-reveal>
                  <SpotlightCard
                    className="summary-card"
                    theme="dark"
                    spotlightColor="#e0c28c"
                    intensity={0.16}
                    spotlightSize={260}
                    softness={0.7}
                    shape="circle"
                    borderGlow={0.55}
                    proximity={80}
                    smoothing={0.3}
                    ambient={false}
                    flare
                    grain={0}
                    style={{
                      "--spotlight-card-surface": "rgba(8, 14, 27, 0.72)",
                      "--spotlight-card-border": "rgba(216, 186, 134, 0.24)",
                    }}
                  >
                    <ArcaneCardDecor rune={1} />
                    <span className="summary-card__index">01</span>
                    <div>
                      <h3>
                        影像全流程
                        <span>PRODUCTION</span>
                      </h3>
                      <p>从概念、分镜、角色与场景生成，到剪辑、声音和成片交付。</p>
                    </div>
                  </SpotlightCard>
                  <SpotlightCard
                    className="summary-card"
                    theme="dark"
                    spotlightColor="#e0c28c"
                    intensity={0.16}
                    spotlightSize={260}
                    softness={0.7}
                    shape="circle"
                    borderGlow={0.55}
                    proximity={80}
                    smoothing={0.3}
                    ambient={false}
                    flare
                    grain={0}
                    style={{
                      "--spotlight-card-surface": "rgba(8, 14, 27, 0.72)",
                      "--spotlight-card-border": "rgba(216, 186, 134, 0.24)",
                    }}
                  >
                    <ArcaneCardDecor rune={5} />
                    <span className="summary-card__index">02</span>
                    <div>
                      <h3>
                        视觉与 IP
                        <span>IDENTITY</span>
                      </h3>
                      <p>聚焦 AI 影像、视觉设计与角色 IP，建立可延展的统一语言。</p>
                    </div>
                  </SpotlightCard>
                  <SpotlightCard
                    className="summary-card"
                    theme="dark"
                    spotlightColor="#e0c28c"
                    intensity={0.16}
                    spotlightSize={260}
                    softness={0.7}
                    shape="circle"
                    borderGlow={0.55}
                    proximity={80}
                    smoothing={0.3}
                    ambient={false}
                    flare
                    grain={0}
                    style={{
                      "--spotlight-card-surface": "rgba(8, 14, 27, 0.72)",
                      "--spotlight-card-border": "rgba(216, 186, 134, 0.24)",
                    }}
                  >
                    <ArcaneCardDecor rune={6} />
                    <span className="summary-card__index">03</span>
                    <div>
                      <h3>
                        创作方法
                        <span>METHOD</span>
                      </h3>
                      <p>围绕角色一致性、镜头连续性与素材修正，让技术服务于叙事。</p>
                    </div>
                  </SpotlightCard>
                </div>

                <div className="about__details" data-reveal>
                  <button
                    type="button"
                    className="about__detail-link"
                    onClick={copyPhone}
                    aria-label="复制手机号 151 7792 4409"
                  >
                    <span>PHONE</span>
                    {phoneCopied ? "已复制" : "151 7792 4409"}
                  </button>
                  <a href="mailto:2265410431@qq.com">
                    <span>EMAIL</span>
                    2265410431@qq.com
                  </a>
                  <div>
                    <span>EDUCATION</span>
                    首都师范大学科德学院
                    <small>数字媒体艺术 / 本科在读 / 2027 届</small>
                  </div>
                </div>

                <div className="about__timeline" data-reveal>
                  <div>
                    <span>2026.10</span>
                    <p>《末班车》AI 短片</p>
                    <small>编剧 / 分镜 / 生成 / 剪辑</small>
                  </div>
                  <div>
                    <span>2026.12</span>
                    <p>《洗班》AI 动画短片</p>
                    <small>LibTV 制作 / 剧本 · 分镜 / 生成</small>
                  </div>
                  <div>
                    <span>2026</span>
                    <p>《吼山怪 · 阿岩》</p>
                    <small>角色 IP / 视觉系统</small>
                  </div>
                  <div>
                    <span>2023—2027</span>
                    <p>首都师范大学科德学院</p>
                    <small>数字媒体艺术</small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section work">
          <div className="section-decor section-decor--work" aria-hidden="true">
            <ArcaneSigil />
          </div>
          <div className="container">
            <div id="work" className="section-anchor" aria-hidden="true" />
            <SectionLabel index="02" label="SELECTED WORK" chapter="第二章 · 作品秘境" note="A CURATED SET OF IMAGES, SYSTEMS & MOVING STORIES" />

            <div className="work__heading" data-reveal>
              <h2>
                精选项目
                <span>/ SELECTED WORK</span>
              </h2>
              <p>从单帧到系统，从角色到叙事。以克制的方式，让每个项目拥有自己的气质。</p>
            </div>

            <WorkStack projects={projects.slice(0, 2)} onOpen={setActiveProject} paused={Boolean(activeProject)} />

            {projects
              .filter((project) => project.boards?.length)
              .map((project) => (
                <div className="project-boards" key={project.id} data-reveal>
                  <div className="project-boards__head">
                    <div>
                      <span>✦ ARCANE GRIMOIRE / 0{project.boards.length} PLATES</span>
                      <h3>
                        {project.title}
                        <em>{project.english}</em>
                      </h3>
                    </div>
                    <p>点击封面开卷 · 拖动书页翻阅</p>
                  </div>

                  <Suspense fallback={null}>
                    <ArcaneTome project={project} />
                    <PosterConveyor posters={productPosters} />
                  </Suspense>
                </div>
              ))}
          </div>
        </section>

        <section className="section capabilities">
          <div className="section-decor section-decor--capabilities" aria-hidden="true">
            <ArcaneSigil />
          </div>
          <div className="container">
            <div id="capabilities" className="section-anchor" aria-hidden="true" />
            <SectionLabel index="03" label="CAPABILITIES" chapter="第三章 · 能力图鉴" note="ONE VISUAL LANGUAGE, TRANSLATED ACROSS MEDIA" />

            <div className="capabilities__intro" data-reveal>
              <h2>
                个人优势
                <span>/ WHAT I DO</span>
              </h2>
              <p>
                从概念到交付，以设计判断组织 AI 工具。
                <br />
                既能进入细节，也能把握整体的视觉方向。
              </p>
            </div>

            <div className="capability-grid">
              {capabilities.map((capability, index) => (
                <BorderGlow
                  key={capability.number}
                  className="capability-card"
                  data-reveal
                  edgeSensitivity={30}
                  glowColor="40 48% 66%"
                  backgroundColor="#080e1b"
                  borderRadius={24}
                  glowRadius={16}
                  glowIntensity={0.72}
                  coneSpread={25}
                  animated={false}
                  colors={["#9db8d2", "#d8b878", "#ead4a8"]}
                  fillOpacity={0}
                >
                  <span className="capability-card__liquid" aria-hidden="true">
                    <span className="capability-card__liquid-rising">
                      <svg className="capability-card__wave capability-card__wave--back" viewBox="0 0 600 40" preserveAspectRatio="none">
                        <path d="M0,20 C25,2 50,2 75,20 C100,38 125,38 150,20 C175,2 200,2 225,20 C250,38 275,38 300,20 C325,2 350,2 375,20 C400,38 425,38 450,20 C475,2 500,2 525,20 C550,38 575,38 600,20 V40 H0 Z" />
                      </svg>
                      <svg className="capability-card__wave capability-card__wave--front" viewBox="0 0 600 40" preserveAspectRatio="none">
                        <path d="M0,20 C25,38 50,38 75,20 C100,2 125,2 150,20 C175,38 200,38 225,20 C250,2 275,2 300,20 C325,38 350,38 375,20 C400,2 425,2 450,20 C475,38 500,38 525,20 C550,2 575,2 600,20 V40 H0 Z" />
                        <path className="capability-card__wave-foam" d="M0,20 C25,38 50,38 75,20 C100,2 125,2 150,20 C175,38 200,38 225,20 C250,2 275,2 300,20 C325,38 350,38 375,20 C400,2 425,2 450,20 C475,38 500,38 525,20 C550,2 575,2 600,20" />
                      </svg>
                    </span>
                  </span>
                  <ArcaneCardDecor rune={null} />
                  <div className="capability-card__top">
                    <span>
                      <i aria-hidden="true">✦</i>
                      {capability.number} / ARCANA
                    </span>
                    <ArrowUpRight size={20} />
                  </div>
                  <div className="capability-card__diagram" aria-hidden="true">
                    <CapabilityDiagram index={index} />
                  </div>
                  <div className="capability-card__mark">
                    <i />
                    {capability.number} — {capability.note}
                  </div>
                  <h3>{capability.title}</h3>
                  <em>{capability.english}</em>
                  <p>{capability.body}</p>
                  <div className="capability-card__tags">
                    {capability.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <span className="capability-card__ghost">{capability.number}</span>
                </BorderGlow>
              ))}
            </div>

            <div className="tool-strip" data-reveal>
              <span>TOOLKIT</span>
              <div>
                <span>CHATGPT</span>
                <i />
                <span>LIBTV</span>
                <i />
                <span>TAPNOW</span>
                <i />
                <span>MIDJOURNEY</span>
                <i />
                <span>STABLE DIFFUSION</span>
                <i />
                <span>剪映专业版</span>
                <i />
                <span>AFTER EFFECTS</span>
                <i />
                <span>PHOTOSHOP</span>
              </div>
            </div>
          </div>
        </section>

        <section className="contact">
          <div className="contact__portal" aria-hidden="true">
            <div className="contact__portal-glow" />
            <div className="contact__portal-ring contact__portal-ring--outer">
              <ArcaneSigil />
            </div>
            <div className="contact__portal-ring contact__portal-ring--inner">
              <ArcaneSigil />
            </div>
          </div>
          <RuneShower variant="contact" />
          <div className="contact__glow" aria-hidden="true" />
          <div className="contact__threads" aria-hidden="true">
            <Suspense fallback={null}>
              <Threads
                color="#c9a76a"
                accentColor="#9db8d2"
                lineCount={70}
                thickness={0.55}
                softness={1.2}
                amplitude={1.5}
                distance={0.4}
                waves={1.0}
                speed={0.5}
                split={0.04}
                fray={0.5}
                angle={22}
                taper={0.85}
                brightness={1.25}
                fade={0.35}
                opacity={0.48}
                enableMouseInteraction={false}
                parting={0}
              />
            </Suspense>
          </div>
          <div className="contact__grid container">
            <div id="contact" className="section-anchor" aria-hidden="true" />
            <div className="contact__top" data-reveal>
              <div>
                <span className="status-dot" />
                <span>AVAILABLE FOR SELECTED PROJECTS</span>
              </div>
              <span>✦ CHAPTER IV · 第四章 · 传送之门</span>
            </div>

            <div className="contact__main">
              <p className="contact__kicker" data-reveal>
                有一个想法？
                <br />
                让它从这里开始。
              </p>

              <h2 data-reveal>
                <span className="reveal-line">
                  <span>LET&apos;S MAKE</span>
                </span>
                <span className="reveal-line">
                  <em>SOMETHING</em>
                </span>
                <span className="reveal-line">
                  <span>WORTH FEELING.</span>
                </span>
              </h2>

              <div className="contact__actions" data-reveal>
                <button
                  type="button"
                  className={`contact__mail ${emailCopied ? "is-copied" : ""}`}
                  onClick={copyEmail}
                  aria-label="复制邮箱 2265410431@qq.com"
                >
                  <span aria-live="polite">
                    {emailCopied ? "邮箱已复制" : "2265410431@qq.com"}
                  </span>
                  <ArrowUpRight size={28} />
                </button>
                <a
                  className="contact__resume"
                  href="/media/Liao-Zhenning-Resume-2026.pdf"
                  target="_blank"
                  rel="noreferrer"
                >
                  <SpecularButton
                    className="contact__resume__btn"
                    size="md"
                    radius={28}
                    tint="#ffffff"
                    tintOpacity={0.05}
                    textColor="#c9c4ba"
                    lineColor="#9db8d2"
                    baseColor="#39434f"
                    intensity={1}
                    idleIntensity={0.35}
                    shineSize={10}
                    shineFade={34}
                    thickness={1.2}
                    glow={1}
                    followMouse
                    proximity={250}
                  >
                    查看完整简历
                    <span>PDF</span>
                  </SpecularButton>
                </a>
              </div>
            </div>

            <footer className="footer">
              <div className="footer__col footer__identity">
                <span className="footer__label">Identity / 身份</span>
                <div className="footer__name">
                  LIAO ZHENNING <em>廖振宁</em>
                </div>
                <small>Visual Designer · AI Creator · Brand Designer</small>
              </div>
              <div className="footer__col footer__links">
                <span className="footer__label">Contact / 联系</span>
                <button
                  type="button"
                  className="footer__tel"
                  onClick={copyPhone}
                  aria-label="复制手机号 151 7792 4409"
                >
                  {phoneCopied ? "已复制" : "151 7792 4409"}
                </button>
              </div>
              <div className="footer__col footer__meta">
                <span className="footer__label">Details / 信息</span>
                <span className="footer__loc">CHINA · {time} CST</span>
                <span className="footer__copy">© {year} All Rights Reserved</span>
              </div>
            </footer>
          </div>
        </section>
      </main>

      <div className={`back-to-top ${scrolled ? "is-visible" : ""}`}>
        {scrolled && (
          <Suspense fallback={null}>
            <SlingButton
            onSend={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            padColor="#f1ede4"
            iconColor="#0c1015"
            accentColor="#9db8d2"
            wellColor="#161c23"
            bandColor="#3a4653"
            size={52}
            strokeWidth={3}
            armAt={48}
            maxPull={160}
            launchSpeed={2600}
            recoil={0.2}
            flight={120}
            particles={12}
            spread={60}
            axis="any"
            tapSends
            ariaLabel="返回顶部"
            />
          </Suspense>
        )}
      </div>

      <ProjectModal project={activeProject} onClose={() => setActiveProject(null)} />
    </div>
  );
}

export default App;
