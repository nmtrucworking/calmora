import { luxuryMotion } from "./luxuryEffects";

export const systemStyles = {
  page: "senova-form-page grid gap-[clamp(2rem,4vw,3.5rem)]",
  hero:
    "senova-form-hero grid min-h-[min(26rem,calc(100svh-10rem))] grid-cols-[minmax(0,1fr)_minmax(16rem,0.55fr)] items-end gap-[clamp(1.5rem,4vw,3rem)] pt-12 max-[900px]:min-h-0 max-[900px]:grid-cols-1 max-[900px]:pt-6 [&_h1]:mt-3 [&_h1]:mb-0 [&_h1]:max-w-[16ch] [&_h1]:font-display [&_h1]:text-[clamp(1.75rem,3.2vw,2.5rem)] [&_h1]:font-[450] [&_h1]:leading-[1.12] [&_h1]:tracking-tight [&_h1]:text-text",
  heroCompact: "min-h-64 items-center",
  eyebrow: "m-0 text-[0.72rem] font-[700] uppercase tracking-[0.18em] text-accent-strong",
  title:
    "mt-3 mb-0 max-w-[16ch] font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-[450] leading-[1.12] tracking-tight text-text",
  heroDescription:
    "mt-3.5 mb-0 max-w-[38rem] text-[0.92rem] leading-[1.7] text-text-muted",
  lead: "leading-[1.7] text-text-muted text-[0.92rem]",
  bodyText: "leading-[1.7] text-text-muted text-[0.88rem]",
  fieldHint: "leading-[1.6] text-text-muted text-[0.82rem]",
  errorText: "m-0 text-[0.82rem] font-[600] leading-[1.6] text-[var(--danger)]",
  successText: "m-0 text-[0.88rem] font-[650] leading-[1.6] text-text",
  heroAside:
    `senova-form-aside grid gap-2 rounded-lg p-[clamp(1.25rem,2.5vw,1.75rem)] ${luxuryMotion.surface} [&_strong]:font-display [&_strong]:text-[1.35rem] [&_strong]:text-[var(--accent)]`,
  panel:
    `senova-form-card grid min-h-44 content-start rounded-lg p-[clamp(1.25rem,2.5vw,1.75rem)] ${luxuryMotion.surface} ${luxuryMotion.cardHover} [&_h2]:mt-2 [&_h2]:mb-0 [&_h2]:font-display [&_h2]:text-[clamp(1.2rem,2vw,1.5rem)] [&_h2]:leading-[1.2] [&_h2]:text-[var(--accent)] [&_h3]:mt-2 [&_h3]:mb-0 [&_h3]:text-[1.05rem] [&_h3]:text-text [&_p]:mt-2 [&_p]:mb-0 [&_p]:leading-[1.65] [&_p]:text-text-muted [&_p]:text-[0.88rem]`,
  formPanel:
    `senova-form-panel rounded-lg p-[clamp(1.25rem,2.5vw,1.75rem)] ${luxuryMotion.surface} [&_h2]:mt-2 [&_h2]:mb-0 [&_h2]:font-display [&_h2]:text-[clamp(1.3rem,2.2vw,1.65rem)] [&_h2]:leading-[1.2] [&_h2]:text-text`,
  thankYouPanel:
    `mx-auto my-12 max-w-[42rem] rounded-lg p-[clamp(1.25rem,2.5vw,2rem)] text-center ${luxuryMotion.surface} [&_h1]:mt-2 [&_h1]:mb-0 [&_h1]:font-display [&_h1]:text-[clamp(1.4rem,2.4vw,1.8rem)] [&_h1]:leading-[1.2] [&_h1]:text-text`,
  qrPanel:
    `mx-auto my-12 grid max-w-[42rem] justify-items-center gap-3.5 rounded-lg p-[clamp(1.25rem,2.5vw,2rem)] text-center ${luxuryMotion.surface} [&_h1]:mt-2 [&_h1]:mb-0 [&_h1]:font-display [&_h1]:text-[clamp(1.4rem,2.4vw,1.8rem)] [&_h1]:leading-[1.2] [&_h1]:text-text`,
  actions: "mt-6 flex flex-wrap gap-2.5 max-[560px]:flex-col",
  primaryButton:
    `inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-accent-gold bg-accent-gold px-4 py-2 text-[0.78rem] font-[650] uppercase tracking-[0.1em] text-[var(--senova-ink)] no-underline shadow-brand-sm disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 hover:border-[var(--senova-gold-400)] hover:bg-[var(--senova-gold-400)] max-[560px]:w-full ${luxuryMotion.button}`,
  secondaryButton:
    `inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[rgba(138,104,37,0.28)] bg-[rgba(255,253,248,0.44)] px-4 py-2 text-[0.78rem] font-[650] uppercase tracking-[0.1em] text-text no-underline shadow-[0_8px_20px_rgba(37,31,21,0.06)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 hover:border-[rgba(138,104,37,0.46)] hover:bg-[var(--surface-strong)] max-[560px]:w-full ${luxuryMotion.button}`,
  iconButton:
    `inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-[var(--radius-sm)] border border-[rgba(138,104,37,0.24)] bg-[rgba(255,253,248,0.38)] px-4 py-2 text-[0.78rem] font-[650] uppercase tracking-[0.1em] text-text no-underline shadow-[0_8px_18px_rgba(37,31,21,0.05)] hover:border-[rgba(138,104,37,0.42)] hover:bg-[var(--surface-strong)] ${luxuryMotion.button}`,
  sectionHeader:
    "max-w-[42rem] [&_h2]:mt-2 [&_h2]:mb-0 [&_h2]:font-display [&_h2]:text-[clamp(1.3rem,2.2vw,1.65rem)] [&_h2]:leading-[1.2] [&_h2]:text-text",
  cardGrid: "grid grid-cols-3 gap-4 max-[900px]:grid-cols-1",
  stepGrid: "grid grid-cols-2 gap-4 max-[900px]:grid-cols-1",
  panelLabel:
    "text-[0.72rem] font-[700] uppercase tracking-[0.16em] text-accent-strong",
  productStrip: "grid grid-cols-3 gap-4 max-[900px]:grid-cols-1",
  productCard:
    `overflow-hidden rounded-lg text-inherit no-underline ${luxuryMotion.surface} ${luxuryMotion.cardHover}`,
  productImage:
    "grid aspect-[4/3] place-items-center bg-[radial-gradient(circle_at_50%_40%,rgba(248,223,147,0.1),transparent_38%),rgba(255,250,240,0.02)] [&_img]:h-auto [&_img]:w-[min(72%,16rem)] [&_img]:drop-shadow-[0_18px_28px_rgba(0,0,0,0.3)]",
  productBody:
    "p-4 [&_h3]:mt-[0.4rem] [&_h3]:mb-0 [&_h3]:text-[1.1rem] [&_h3]:text-text",
  inlineLink:
    "mt-[0.85rem] inline-flex min-h-11 w-fit items-center text-[0.86rem] font-extrabold text-[var(--accent)] no-underline hover:text-[var(--senova-gold-400)]",
  statusBadge:
    "inline-flex w-fit rounded-full border border-[rgba(248,223,147,0.2)] bg-[rgba(248,223,147,0.08)] px-[0.65rem] py-[0.3rem] text-[0.75rem] font-extrabold text-accent-strong",
  formLayout:
    "grid grid-cols-[minmax(0,0.68fr)_minmax(20rem,0.72fr)] items-start gap-[clamp(1.25rem,4vw,3rem)] max-[900px]:grid-cols-1",
  form: "mt-[1.4rem] grid gap-4",
  fieldGroup:
    "grid gap-[0.45rem] [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-border [&_input]:bg-surface-strong [&_input]:px-[0.9rem] [&_input]:py-[0.78rem] [&_input]:text-text [&_input]:outline-none [&_input]:transition-[border-color,box-shadow,background] [&_input]:duration-[320ms] [&_input]:ease-[cubic-bezier(0.22,1,0.36,1)] [&_input:focus]:border-[var(--accent)] [&_input:focus]:shadow-[0_0_0_3px_rgba(138,104,37,0.14)] [&_label]:text-[0.88rem] [&_label]:font-extrabold [&_label]:text-[var(--accent-strong)] [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-border [&_select]:bg-surface-strong [&_select]:px-[0.9rem] [&_select]:py-[0.78rem] [&_select]:text-text [&_select]:outline-none [&_select]:transition-[border-color,box-shadow,background] [&_select]:duration-[320ms] [&_select]:ease-[cubic-bezier(0.22,1,0.36,1)] [&_select:focus]:border-[var(--accent)] [&_select:focus]:shadow-[0_0_0_3px_rgba(138,104,37,0.14)] [&_textarea]:min-h-32 [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-lg [&_textarea]:border [&_textarea]:border-border [&_textarea]:bg-surface-strong [&_textarea]:px-[0.9rem] [&_textarea]:py-[0.78rem] [&_textarea]:text-text [&_textarea]:outline-none [&_textarea]:transition-[border-color,box-shadow,background] [&_textarea]:duration-[320ms] [&_textarea]:ease-[cubic-bezier(0.22,1,0.36,1)] [&_textarea:focus]:border-[var(--accent)] [&_textarea:focus]:shadow-[0_0_0_3px_rgba(138,104,37,0.14)]",
  choiceGroup:
    "m-0 grid gap-3 rounded-lg border border-border bg-[rgba(255,250,240,0.02)] p-4 [&_input]:mt-[0.2rem] [&_input]:h-4 [&_input]:w-4 [&_input]:accent-primary [&_label]:grid [&_label]:grid-cols-[auto_minmax(0,1fr)] [&_label]:items-start [&_label]:gap-[0.7rem] [&_label]:leading-[1.55] [&_label]:text-text-muted [&_legend]:px-[0.35rem] [&_legend]:text-[0.88rem] [&_legend]:font-extrabold [&_legend]:text-[var(--accent)]",
  hiddenField: "absolute -left-[100vw] h-px w-px overflow-hidden",
  inlineFields: "grid grid-cols-2 gap-4 max-[560px]:grid-cols-1",
  qrIcon: "h-12 w-12 text-[var(--accent)]",
} as const;
