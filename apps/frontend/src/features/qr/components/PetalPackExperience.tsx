import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { Link } from "@app/router/RouterContext";
import { trackEvent } from "@shared/analytics/analytics";
import type { SenovaProduct } from "@features/products/data/products";
import { LotusBrewTimer } from "./LotusBrewTimer";
import { TraceabilitySheet } from "./TraceabilitySheet";
import styles from "./PetalPackExperience.module.css";
import { useLanguage } from "@app/providers/LanguageContext";
import { getLocalizedProduct } from "@features/content/i18n";
import { publicImageUrl } from "@shared/utils/publicImageUrl";
import { acquireBodyScrollLock } from "@shared/utils/scrollLock";

const ASSET_ROOT = "/assets/UX/petal-pack";
const SCENE_IMAGES = ["FM.png", "touch.png", "open.png", "sense.png", "brew.png", "wait.png", "enjoy.png"];
type PetalPackExperienceProps = {
  batchCode: string;
  traceCode?: string;
  contentVersion: string;
  contentViewed: string;
  product: SenovaProduct;
};

type RitualSceneProps = {
  action?: ReactNode;
  children?: ReactNode;
  compareImage?: string;
  image: string;
  imageAlt: string;
  index: number;
  label: string;
  title: string;
  tone?: "dark" | "ivory";
  topBar: ReactNode;
};

function RitualScene({
  action,
  children,
  compareImage,
  image,
  imageAlt,
  index,
  label,
  title,
  tone = "dark",
  topBar,
}: RitualSceneProps) {
  const { language } = useLanguage();
  return (
    <section className={styles.scene} data-scene={index} data-tone={tone} aria-labelledby={`petal-scene-${index}`}>
      <div className={styles.media} role="img" aria-label={imageAlt}>
        {compareImage ? (
          <>
            <img className={styles.compareBefore} src={publicImageUrl(compareImage)} alt="" />
            <img className={styles.compareAfter} src={publicImageUrl(image)} alt="" />
            <div className={styles.compareLabel} aria-hidden="true">
              <span>{language === "vi" ? "Trước" : "Before"}</span><span>{language === "vi" ? "Sau khi tách nhẹ" : "After gently opening"}</span>
            </div>
          </>
        ) : (
          <img src={publicImageUrl(image)} alt="" fetchPriority={index === 0 ? "high" : "auto"} />
        )}
      </div>
      <div className={styles.sceneVeil} aria-hidden="true" />
      <div className={styles.sceneTexture} aria-hidden="true" />
      <div className={styles.sceneFrame}>
        {topBar}
        <div className={styles.sceneCopy}>
          <span className={styles.sceneOrdinal} aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <p className={styles.sceneLabel}>{label}</p>
          <h1 id={`petal-scene-${index}`}>{title}</h1>
          {children}
        </div>
        {action ? <div className={styles.sceneAction}>{action}</div> : null}
      </div>
    </section>
  );
}

function PrimaryAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className={styles.primaryAction} type="button" onClick={onClick}>
      <span>{children}</span><ArrowRight aria-hidden="true" />
    </button>
  );
}

export function PetalPackExperience({
  batchCode,
  traceCode,
  contentVersion,
  contentViewed,
  product,
}: PetalPackExperienceProps) {
  const { language } = useLanguage();
  const localizedProduct = getLocalizedProduct(product, language);
  const isClassic = product.slug === "classic";
  const isGiftSet = product.slug === "gift-set";
  const fallbackBatchCode = isGiftSet ? "GS-2601-A" : isClassic ? "CL-2601-A" : "PP-2601-A";
  const defaultBatch = localizedProduct.batchLabel?.match(/[A-Z]{2}-[A-Z0-9-]+/)?.[0] ?? fallbackBatchCode;
  const heroTitle =
    product.slug === "petal-pack" ? "Petal Pack" : localizedProduct.name || product.name;
  const waterMl = product.brewing?.waterVolume?.max ?? 220;
  const waterTemp = product.brewing?.waterTemperature?.max ?? 85;
  const portionNum = isClassic ? "03" : "01";
  const copy = language === "vi"
    ? {
        ritualBrand: "LIÊN TRÀ HOÀ THỨC",
        batch: "Lô", soundOff: "Tắt âm thanh", soundOn: "Bật âm thanh", story: "Chuyện Việt", sound: "Âm cảnh", enableSound: "Bật âm", progress: "Tiến trình Liên Trà Hoà Thức",
        traceShort: "Truy xuất", traceNow: "Truy xuất nguồn gốc ngay", skipStory: "Bỏ qua chuyện kể · Đến Thưởng Vị",
        start: "Khởi mở Liên Trà Hoà Thức", heroLabel: "SENOVA · LIÊN TRÀ HOÀ THỨC", heroAlt: `${heroTitle} và tách trà sen giữa không gian hồ sen`,
        tagline: isClassic ? "Trà ướp hương sen · Nếp tĩnh hằng ngày" : isGiftSet ? "Hộp quà trao tặng · Chuyện Việt ngân nga" : "Một búp sen · Một lần pha",
        oneBrew: "Lục thức giao hoà",
        held: isClassic ? "Tôi đã chuẩn bị trà và ấm" : "Tôi đã nâng nhẹ búp sen",
        touchAlt: "Bàn tay giữ nhẹ trà sen Senova trước khi pha",
        touchLabel: "Thức 01 · Tĩnh Quan",
        touchTitle: isClassic ? "Ngắm sắc trà khô, lắng nhịp tĩnh" : "Ngắm dáng sen, chạm nét mộc",
        touchText: isClassic
          ? "Mở hộp trà Senova Classic, quan sát cánh trà xanh Lâm Đồng ướp hương sen mộc mạc và làm nóng nhẹ ấm chén."
          : isGiftSet
            ? "Mở hộp quà Senova Gift Set, đọc tấm thiệp câu chuyện và nâng nhẹ búp sen sấy khô nguyên bông ở phần đáy."
            : "Lấy búp sen sấy khô nguyên bông khỏi lớp bao. Quan sát sắc cánh tự nhiên và giữ nhẹ ở phần đáy, không bóp cánh.",
        opened: isClassic ? "Tôi đã đong trà vào ấm" : "Tôi đã khai mở cánh sen",
        openAlt: "Hai trạng thái trước và sau khi tách nhẹ cánh ngoài của búp sen",
        openLabel: "Thức 02 · Khai Liên",
        openTitle: isClassic ? "Đánh thức cánh trà trong ấm nóng" : "Tách nhẹ cánh ngoài, đánh thức sen",
        openText: isClassic
          ? "Đặt lượng trà vừa đủ vào ấm hoặc chén khải đã tráng ấm để hơi nhiệt nhẹ nhàng đánh thức hương sen đầu tiên."
          : "Mở nhẹ một khoảng thở giữa các lớp cánh ngoài để tầng hương sen và trà bắt đầu hé lộ.",
        caution: isClassic
          ? "Tráng ấm bằng nước ấm rồi đổ đi trước khi cho trà khô vào để hương sen lan toả thanh sạch."
          : "Không tháo rời cánh sen và không lấy túi trà định lượng ra khỏi lòng búp.",
        senseAlt: "Người thưởng trà đưa trà lại gần để cảm nhận hương mộc", senseLabel: "Thức 03 · Tức Hương", senseTitle: "Chậm một nhịp thở, đón hương đầu.", senseText: isClassic ? "Nâng nhẹ nắp ấm, lắng một nhịp thở sâu." : "Đưa búp sen lại gần, lắng nhẹ hơi thở.", senseNote: "Ghi nhận làn hương sen An Giang quyện trà xanh Lâm Đồng trước khi chạm nước.", aromaAria: "Sắc hương đầu tiên bạn cảm nhận", aromas: ["Thanh khiết", "Dịu ngọt", "Rõ nét", "Đang lắng cảm"],
        brewAction: "Bước vào 3 phút Tĩnh Đợi", brewAlt: "Rót nước chậm để trà và hương sen giao hoà", brewLabel: "Thức 04 · Giao Hoà", brewTitle: "Rót chậm để sen và trà giao hoà", experimental: "Thông số pha chuẩn hoá", teaAmount: "Định lượng", bud: isClassic ? "gram trà rời" : "búp (2g trà)", waterAmount: "Lượng nước", temperature: "Nhiệt độ",
        brewText: isClassic
          ? "Rót chậm dòng nước ấm theo vòng tròn quanh thành ấm để cánh trà mở đều, giữ trọn vị ngọt hậu và hương sen thanh khiết."
          : "Đặt nguyên búp vào ly, giữ dây túi lọc bên ngoài. Rót chậm dòng nước ấm quanh búp để nhiệt và nước kết nối sen cùng trà.",
        enjoyAction: "Bước sang Thưởng Vị", waitAlt: "Cánh sen và trà dần mở trong nước ấm", waitLabel: "Thức 05 · Tĩnh Đợi", waitTitle: "Để hương trà mở cùng chuyện Việt ngân nga", narrating: "Chuyện Việt từ đầm sen đến đồi trà đang ngân nga",
        enjoyAlt: "Khoảnh khắc thưởng tách trà Senova bên khung cửa nhìn ra hồ sen", enjoyLabel: "Thức 06 · Thưởng Vị", enjoyTitle: "Sen trà viên mãn, lưu giữ dư âm.", complete: "Liên Trà Hoà Thức trọn vẹn.", memorable: "Thức nào đọng lại sâu nhất trong bạn?", memories: ["Tĩnh Quan · Phút ngắm nhìn đầu tiên", "Khai Liên · Đánh thức tầng hương", "Tức Hương · Làn hương mộc", "Tĩnh Đợi · Phút chờ nghe chuyện", "Thưởng Vị · Sắc và hậu vị trà"], preorder: `Đặt trước ${heroTitle}`, trace: "Xem nguồn gốc và lô sản phẩm", feedback: "Gửi phản hồi chi tiết",
      }
    : {
        ritualBrand: "LIÊN TRÀ HOÀ THỨC",
        batch: "Batch", soundOff: "Turn sound off", soundOn: "Turn sound on", story: "Story", sound: "Ambience", enableSound: "Sound on", progress: "Liên Trà Hoà Thức progress",
        traceShort: "Origin", traceNow: "Go to product traceability", skipStory: "Skip story · Proceed to Thưởng Vị",
        start: "Begin Liên Trà Hoà Thức", heroLabel: "SENOVA · LOTUS–TEA HARMONY RITUAL", heroAlt: `${heroTitle} and a cup of lotus tea by a lotus pond`,
        tagline: isClassic ? "Lotus-scented green tea · Daily quietude" : isGiftSet ? "Curated gift box · Vietnamese stories" : "One lotus bud · One brew",
        oneBrew: "Six movements in harmony",
        held: isClassic ? "I have prepared the tea leaves" : "I am holding the lotus bud",
        touchAlt: "Gently holding Senova lotus tea before brewing",
        touchLabel: "01 · Tĩnh Quan (Still Gaze)",
        touchTitle: isClassic ? "Observe the dry leaves, settle your pace" : "Observe the blossom, hold its quiet form",
        touchText: isClassic
          ? "Open Senova Classic, observe the lotus-scented Lam Dong green tea leaves, and gently warm your teapot or cup."
          : isGiftSet
            ? "Unbox your Senova Gift Set, pause over the story card, and lift the whole dried lotus bud gently at its base."
            : "Lift the whole dried lotus bud from its wrap. Take in its natural petal geometry and hold gently at the base without squeezing.",
        opened: isClassic ? "I have placed the tea in the vessel" : "I have parted the outer petals",
        openAlt: "Before and after gently opening the outer lotus petals",
        openLabel: "02 · Khai Liên (Petal Unfolding)",
        openTitle: isClassic ? "Awaken the tea leaves in a warm vessel" : "Part the outer petals to awaken the bud",
        openText: isClassic
          ? "Place a measured portion of tea into the warmed vessel so gentle residual heat awakens the first lotus notes."
          : "Create a gentle opening between the outer petals so the sleeping floral and tea notes can breathe.",
        caution: isClassic
          ? "Pre-warm and empty the vessel before adding dry leaves so the pure floral aroma rises cleanly."
          : "Do not detach the lotus petals or remove the portioned tea sachet from inside the bud.",
        senseAlt: "Bringing the lotus tea close to sense its dry aroma", senseLabel: "03 · Tức Hương (First Breath)", senseTitle: "Slow one breath to welcome the first aroma.", senseText: isClassic ? "Lift the vessel lid slightly and pause." : "Bring the lotus bud closer and pause.", senseNote: "Register pure An Giang lotus meeting Lam Dong green tea before water touches it.", aromaAria: "The first aroma note you notice", aromas: ["Crisp & pure", "Soft & sweet", "Distinct", "Still noticing"],
        brewAction: "Enter the 3-minute Tĩnh Đợi", brewAlt: "Pouring warm water slowly to unite lotus and tea", brewLabel: "04 · Giao Hoà (Harmonious Infusion)", brewTitle: "Pour slowly as lotus and tea unite", experimental: "Standardized brewing guide", teaAmount: "Portion", bud: isClassic ? "g loose leaf" : "bud (2g tea)", waterAmount: "Water", temperature: "Temperature",
        brewText: isClassic
          ? "Pour warm water in a slow circular stream along the vessel rim so the leaves unfurl evenly with a clean sweet finish."
          : "Place the whole bud in your cup, keeping the filter string outside. Pour warm water slowly around the bud so lotus and tea infuse in harmony.",
        enjoyAction: "Proceed to Thưởng Vị", waitAlt: "Lotus and tea gradually opening in warm water", waitLabel: "05 · Tĩnh Đợi (Quiet Steep & Story)", waitTitle: "Let the aroma bloom as the Vietnamese story unfolds", narrating: "The story from lotus wetlands to tea highlands is playing",
        enjoyAlt: "Enjoying Senova tea beside a window overlooking a lotus pond", enjoyLabel: "06 · Thưởng Vị (Savour & Resonance)", enjoyTitle: "Lotus and tea in full harmony.", complete: "Liên Trà Hoà Thức is complete.", memorable: "Which movement lingers with you most?", memories: ["Tĩnh Quan · First quiet gaze", "Khai Liên · Awakening the aroma", "Tức Hương · Pure dry fragrance", "Tĩnh Đợi · Steep & cultural story", "Thưởng Vị · Amber liquor & finish"], preorder: `Preorder ${heroTitle}`, trace: "View origin and product batch", feedback: "Send detailed feedback",
      };
  const displayBatch = batchCode.trim().toUpperCase() || defaultBatch;
  const targetTraceCode = (traceCode || displayBatch).trim().toUpperCase();
  const backgroundAudioRef = useRef<HTMLAudioElement>(null);
  const storyAudioRef = useRef<HTMLAudioElement>(null);
  const aromaAdvanceRef = useRef<number | undefined>(undefined);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isNarrating, setIsNarrating] = useState(false);
  const [aroma, setAroma] = useState("");
  const [memory, setMemory] = useState("");
  const [waitComplete, setWaitComplete] = useState(false);
  const [isTraceOpen, setIsTraceOpen] = useState(false);
  const nextScene = useCallback(() => setSceneIndex((current) => Math.min(current + 1, 6)), []);

  useEffect(() => {
    const background = backgroundAudioRef.current;
    const story = storyAudioRef.current;

    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const releaseScrollLock = acquireBodyScrollLock({ lockHtml: true, disableOverscroll: true });

    SCENE_IMAGES.forEach((filename) => {
      const image = new Image();
      image.src = `${ASSET_ROOT}/${filename}`;
    });
    return () => {
      if (aromaAdvanceRef.current) window.clearTimeout(aromaAdvanceRef.current);
      background?.pause();
      story?.pause();
      releaseScrollLock();
    };
  }, []);

  useEffect(() => {
    const background = backgroundAudioRef.current;
    const story = storyAudioRef.current;
    if (!background || !story) return;

    if (sceneIndex !== 5) {
      story.pause();
      background.volume = 0.34;
      return;
    }

    if (!soundEnabled) return;
    background.volume = 0.1;
    story.currentTime = 0;
    story.volume = 0.82;
    void story.play().then(() => setIsNarrating(true)).catch(() => setIsNarrating(false));

    const restoreMusic = () => {
      setIsNarrating(false);
      background.volume = 0.34;
    };
    story.addEventListener("ended", restoreMusic);
    return () => {
      story.removeEventListener("ended", restoreMusic);
      story.pause();
      restoreMusic();
    };
  }, [sceneIndex, soundEnabled]);

  const startRitual = useCallback(() => {
    const background = backgroundAudioRef.current;
    if (background) {
      background.volume = 0.34;
      void background.play().then(() => setSoundEnabled(true)).catch(() => setSoundEnabled(false));
    }
    trackEvent({ eventName: "ritual_start", productSlug: product.slug, batchCode: displayBatch, contentVersion, contentViewed });
    nextScene();
  }, [contentVersion, contentViewed, displayBatch, nextScene, product.slug]);

  const completeScene = useCallback((status: string) => {
    trackEvent({
      eventName: "ritual_step_complete",
      productSlug: product.slug,
      batchCode: displayBatch,
      contentVersion,
      contentViewed,
      status,
    });
    nextScene();
  }, [contentVersion, contentViewed, displayBatch, nextScene, product.slug]);

  const toggleSound = useCallback(() => {
    const background = backgroundAudioRef.current;
    const story = storyAudioRef.current;
    if (!background || !story) return;
    if (soundEnabled) {
      background.pause();
      story.pause();
      setIsNarrating(false);
      setSoundEnabled(false);
      return;
    }
    background.volume = sceneIndex === 5 ? 0.1 : 0.34;
    void background.play().then(() => setSoundEnabled(true)).catch(() => setSoundEnabled(false));
  }, [sceneIndex, soundEnabled]);

  const selectAroma = useCallback((value: string) => {
    setAroma(value);
    trackEvent({
      eventName: "ritual_sensory_note",
      productSlug: product.slug,
      batchCode: displayBatch,
      contentVersion,
      contentViewed,
      status: value,
    });
    aromaAdvanceRef.current = window.setTimeout(nextScene, 650);
  }, [contentVersion, contentViewed, displayBatch, nextScene, product.slug]);

  const topBar = useMemo(() => (
    <div className={styles.ritualHeader}>
      <div className={styles.identityBar}>
        <div className={styles.ritualIdentity}>
          <span className={styles.ritualIdentityCopy}>
            <strong>{copy.ritualBrand}</strong>
            <small>{heroTitle} <i aria-hidden="true">·</i> {copy.batch} {displayBatch}</small>
          </span>
        </div>
        <div className={styles.ritualControls}>
          <span className={styles.stepCount} aria-hidden="true">
            {String(sceneIndex + 1).padStart(2, "0")} <i>/</i> 07
          </span>
          <button type="button" onClick={() => setIsTraceOpen(true)} aria-label={copy.trace}>
            <ShieldCheck aria-hidden="true" />
            <span>{copy.traceShort}</span>
          </button>
          {sceneIndex > 0 ? (
            <button type="button" onClick={toggleSound} aria-label={soundEnabled ? copy.soundOff : copy.soundOn}>
              {soundEnabled ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              <span>{isNarrating ? copy.story : soundEnabled ? copy.sound : copy.enableSound}</span>
            </button>
          ) : null}
        </div>
      </div>
      <div
        className={styles.ritualProgress}
        role="progressbar"
        aria-label={copy.progress}
        aria-valuemin={1}
        aria-valuemax={7}
        aria-valuenow={sceneIndex + 1}
      >
        <span style={{ width: `${((sceneIndex + 1) / 7) * 100}%` }} />
      </div>
    </div>
  ), [copy.batch, copy.enableSound, copy.progress, copy.ritualBrand, copy.sound, copy.soundOff, copy.soundOn, copy.story, copy.trace, copy.traceShort, displayBatch, heroTitle, isNarrating, sceneIndex, soundEnabled, toggleSound]);

  let scene: ReactNode;
  if (sceneIndex === 0) {
    scene = (
      <RitualScene
        action={
          <>
            <PrimaryAction onClick={startRitual}>{copy.start}</PrimaryAction>
            <Link className={styles.secondaryAction} href={`/trace/${encodeURIComponent(targetTraceCode)}`}>
              <span>{copy.traceNow}</span>
              <ShieldCheck aria-hidden="true" />
            </Link>
          </>
        }
        image={`${ASSET_ROOT}/FM.png`}
        imageAlt={copy.heroAlt}
        index={0}
        label={copy.heroLabel}
        title={heroTitle}
        topBar={topBar}
      >
        <p className={styles.revealTagline}>{copy.tagline} <span>·</span> {copy.oneBrew}</p>
        <p className={styles.batchLine}>{copy.batch} {displayBatch}</p>
      </RitualScene>
    );
  } else if (sceneIndex === 1) {
    scene = (
      <RitualScene
        action={<PrimaryAction onClick={() => completeScene("touch")}>{copy.held}</PrimaryAction>}
        image={`${ASSET_ROOT}/touch.png`}
        imageAlt={copy.touchAlt}
        index={1}
        label={copy.touchLabel}
        title={copy.touchTitle}
        topBar={topBar}
      >
        <p>{copy.touchText}</p>
      </RitualScene>
    );
  } else if (sceneIndex === 2) {
    scene = (
      <RitualScene
        action={<PrimaryAction onClick={() => completeScene("open")}>{copy.opened}</PrimaryAction>}
        compareImage={`${ASSET_ROOT}/touch.png`}
        image={`${ASSET_ROOT}/open.png`}
        imageAlt={copy.openAlt}
        index={2}
        label={copy.openLabel}
        title={copy.openTitle}
        topBar={topBar}
      >
        <p>{copy.openText}</p>
        <p className={styles.caution}>{copy.caution}</p>
      </RitualScene>
    );
  } else if (sceneIndex === 3) {
    scene = (
      <RitualScene
        image={`${ASSET_ROOT}/sense.png`}
        imageAlt={copy.senseAlt}
        index={3}
        label={copy.senseLabel}
        title={copy.senseTitle}
        topBar={topBar}
      >
        <p className={styles.sensoryVerse}>{copy.senseText}<br />{copy.senseNote}</p>
        <div className={styles.aromaChoices} aria-label={copy.aromaAria}>
          {copy.aromas.map((option) => (
            <button
              className={aroma === option ? styles.choiceSelected : ""}
              disabled={Boolean(aroma)}
              key={option}
              type="button"
              onClick={() => selectAroma(option)}
            >
              {aroma === option ? <Check aria-hidden="true" /> : null}{option}
            </button>
          ))}
        </div>
      </RitualScene>
    );
  } else if (sceneIndex === 4) {
    scene = (
      <RitualScene
        action={<PrimaryAction onClick={() => completeScene("brew")}>{copy.brewAction}</PrimaryAction>}
        image={`${ASSET_ROOT}/brew.png`}
        imageAlt={copy.brewAlt}
        index={4}
        label={copy.brewLabel}
        title={copy.brewTitle}
        topBar={topBar}
      >
        <span className={styles.experimentalLabel}>{copy.experimental}</span>
        <dl className={styles.brewSpecs}>
          <div><dt>{copy.teaAmount}</dt><dd>{portionNum} <span>{copy.bud}</span></dd></div>
          <div><dt>{copy.waterAmount}</dt><dd>{waterMl} <span>ml</span></dd></div>
          <div><dt>{copy.temperature}</dt><dd>≈ {waterTemp}<span>°C</span></dd></div>
        </dl>
        <p>{copy.brewText}</p>
      </RitualScene>
    );
  } else if (sceneIndex === 5) {
    scene = (
      <RitualScene
        action={waitComplete ? (
          <PrimaryAction onClick={() => {
            completeScene("wait");
            trackEvent({ eventName: "ritual_complete", productSlug: product.slug, batchCode: displayBatch, contentVersion, contentViewed });
          }}>
            {copy.enjoyAction}
          </PrimaryAction>
        ) : (
          <button
            type="button"
            className={styles.secondaryAction}
            onClick={() => {
              completeScene("wait-skipped");
              trackEvent({ eventName: "ritual_complete", productSlug: product.slug, batchCode: displayBatch, contentVersion, contentViewed });
            }}
          >
            <span>{copy.skipStory}</span>
            <ArrowRight aria-hidden="true" />
          </button>
        )}
        image={`${ASSET_ROOT}/wait.png`}
        imageAlt={copy.waitAlt}
        index={5}
        label={copy.waitLabel}
        title={copy.waitTitle}
        topBar={topBar}
      >
        <LotusBrewTimer onComplete={() => setWaitComplete(true)} />
        {isNarrating ? <p className={styles.narrationStatus} role="status">{copy.narrating}</p> : null}
      </RitualScene>
    );
  } else {
    const feedbackHref = `/feedback/${product.slug}?batch=${encodeURIComponent(displayBatch)}&source=qr`;
    scene = (
      <RitualScene
        image={`${ASSET_ROOT}/enjoy.png`}
        imageAlt={copy.enjoyAlt}
        index={6}
        label={copy.enjoyLabel}
        title={copy.enjoyTitle}
        topBar={topBar}
        tone="ivory"
      >
        <p className={styles.completionLine}>{copy.complete}</p>
        <fieldset className={styles.memoryChoices}>
          <legend>{copy.memorable}</legend>
          {copy.memories.map((option) => (
            <label className={memory === option ? styles.memorySelected : ""} key={option}>
              <input
                type="radio"
                name="petal-memory"
                value={option}
                checked={memory === option}
                onChange={() => {
                  setMemory(option);
                  trackEvent({ eventName: "ritual_reflection", productSlug: product.slug, batchCode: displayBatch, contentVersion, contentViewed, status: option });
                }}
              />
              <span>{option}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.completionActions}>
          <Link
            className={styles.primaryLink}
            href={`/products/${product.slug}`}
            onClick={() => trackEvent({ eventName: "order_request_click", productSlug: product.slug, batchCode: displayBatch, contentVersion, contentViewed, source: "qr" })}
          >
            {copy.preorder} <ArrowRight aria-hidden="true" />
          </Link>
          <button type="button" onClick={() => setIsTraceOpen(true)}>{copy.trace}</button>
          <Link href={feedbackHref}>{copy.feedback}</Link>
        </div>
      </RitualScene>
    );
  }

  return (
    <article className={styles.experience}>
      <audio ref={backgroundAudioRef} src="/media/The_Vessel_s_Quietude.mp3" loop preload="auto" />
      <audio ref={storyAudioRef} src="/media/petal-pack.mp3" preload="auto" />
      {scene}
      <TraceabilitySheet
        batchCode={displayBatch}
        traceCode={targetTraceCode}
        productName={localizedProduct.name || product.name}
        isOpen={isTraceOpen}
        onClose={() => setIsTraceOpen(false)}
      />
    </article>
  );
}
