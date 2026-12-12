/**
 * /onboard-brand — "Set up your Brand".
 *
 * The screen is unchanged. What changed is everything under it: this used to
 * assemble a legacy payload at the end — data-URL logos, an inline `assets[]`,
 * a tiered create-then-patch fallback around the browser storage budget — and
 * now it drives the V3 pipeline instead.
 *
 *   Continue    creates the brand (brand-first), sends the supplied material to
 *               the Library, then runs understanding
 *   processing  the BrandingOS 9-dot mark, narrating only work that is running
 *   review      the same "Review your uploads" panel, now a projection of the
 *               canonical brand
 *   Open my     finishes: marks onboarding complete and hands off to Setup
 *   brand
 *
 * The ~180 lines of storage-budget recovery are gone with the model that needed
 * them: because the brand exists from the first Continue, every later write is
 * an ordinary write against a real id, and material is in the Library rather
 * than embedded on the record.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CosmosShell } from '../components/CosmosShell';
import { BrandMark } from '../components/BrandMark';
import { FlowSwitch } from '../components/FlowSwitch';
import { FooterCTA } from '../components/FooterCTA';
import { SetupPanel } from '../panels/SetupPanel';
import { UploadsReviewPanel } from '../panels/UploadsReviewPanel';

import { useV4Store } from '../store/onboardingV4Store';
import { extractDominantColors, genId, normalizeHex } from '../utils/assetUpload';
import { useBrandStore } from '@/shared/store/brandStore';
import { useSessionStore } from '@/shared/store/sessionStore';
import { container } from '@/core/container/ServiceContainer';
import { SERVICE_KEYS } from '@/core/types/services';
import type { IBrandContextService } from '@/core/services/IBrandContextService';
import type { Brand } from '@/shared/types/brand';
import { atStep, placeholderPaths, readOnboardingState, resumeStep } from '@/shared/onboarding/onboardingState';
import { UnderstandingStage } from '@/features/onboarding/steps/UnderstandingStage';
import { createFailureMessage } from '@/features/onboarding/understanding/createBrand';
import { planStages, findingsFrom, createStageSignals, type Finding, type StageSignals } from '@/features/onboarding/understanding/stages';
import { scanTarget, type ScanTarget } from '@/features/onboarding/website/detectSite';
import { runScan, type ScanRunResult } from '@/features/onboarding/website/scanRun';
import { defaultScanDeps } from '@/features/onboarding/website/scanClient';
import { ScanNotice, type ScanReport } from '@/features/onboarding/website/ScanNotice';
import type { Understanding } from '@/features/onboarding/understanding/interpret';
import { withWebsiteScan, type WebsiteScanSummary } from '@/shared/onboarding/onboardingState';
import { groupFontFamilies } from '@/features/onboarding/understanding/fonts';
import { classifyLogos } from '@/features/onboarding/understanding/logoClassify';
import { looksLikeBrief } from '@/features/onboarding/brief/parseBrief';
import { readArtwork, type Artwork } from '@/features/onboarding/understanding/artwork';
import {
  brandRepository,
  createBrand as createTheBrand,
  labelOf,
  project,
  understand,
  type Projection,
} from '@/features/onboarding/bridge/v4Bridge';
import { destinationAfterFinish, finishOnboarding } from '@/features/onboarding/understanding/finish';
import {
  createReviewWriter,
  websiteOf,
  type ReviewWriter,
} from '@/features/onboarding/bridge/reviewWriteThrough';
import { SUGGESTED_FONT_SUB } from '../panels/UploadsReviewPanel';

const PANEL_META: Record<1 | 2 | 3, { caption?: string; label: string }> = {
  1: { label: 'Continue' },
  2: { label: 'Continue' },
  3: { label: 'Open my brand' },
};

const HEADINGS: Record<1 | 2, { title: string; subtitle: string }> = {
  1: {
    title: 'Set up your Brand',
    subtitle: 'Upload your brand and let the system structure everything for you.',
  },
  2: {
    title: 'Tell us about it',
    subtitle: 'Describe the brand, and bring anything you already have.',
  },
};

/**
 * Which panel a URL asks for.
 *
 * The step is in the URL rather than only in memory, so refreshing, sharing or
 * landing back on the flow does something sensible, and so each step is
 * distinguishable in analytics. A hash was rejected: it is not sent to the
 * server, collides with in-page anchoring, and reads as a fragment of one page
 * rather than a step of a flow.
 *
 * The pre-brand steps hold nothing durable, so `?step=details` on a cold load
 * falls back to the first panel rather than showing a details screen for a
 * brand with no name. Review is different — the brand exists by then, so
 * `/onboard-brand/:slug?step=review` is genuinely restorable.
 */
const STEP_PARAM: Record<1 | 2 | 3, string | null> = { 1: null, 2: 'details', 3: 'review' };

export function SetUpScreen() {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const [sp] = useSearchParams();
  const then = sp.get('then');
  const askedStep = sp.get('step');
  const define = useV4Store((s) => s.define);
  const assets = useV4Store((s) => s.assets);
  const setupPanel = useV4Store((s) => s.setupPanel);
  const setSetupPanel = useV4Store((s) => s.setSetupPanel);
  const updateDefine = useV4Store((s) => s.updateDefine);
  const updateAsset = useV4Store((s) => s.updateAsset);

  const createBrand = useBrandStore((s) => s.create);
  const updateBrand = useBrandStore((s) => s.update);
  const brands = useBrandStore((s) => s.list);
  const userId = useSessionStore((s) => s.user?.id);

  const [busy, setBusy] = useState(false);
  const [brand, setBrand] = useState<Brand | null>(null);
  const [processing, setProcessing] = useState(false);
  const [findings, setFindings] = useState<Record<string, Finding | null>>({});
  /** The website scan's stage signals: each stage ends on its real event. */
  const signalsRef = useRef<StageSignals | null>(null);
  /** The site being read this run, decided at Continue (pill wins over the description). */
  const targetRef = useRef<ScanTarget | null>(null);
  /** What the scan did, for the notice above the review and the toast on arrival. */
  const [scanReport, setScanReport] = useState<ScanReport | null>(null);
  const scanReportRef = useRef<ScanReport | null>(null);
  /** Where website values came from, keyed by path — the marker's copy after a reload. */
  const websiteOriginsRef = useRef<Record<string, string>>({});
  const [projection, setProjection] = useState<Projection | null>(null);
  /**
   * What each picture turned out to be, read once during processing and reused.
   * Rendering eight images to a canvas on every projection would be wasteful,
   * and the artwork does not change while the review is open.
   */
  const artworkRef = useRef<Map<string, Artwork | null>>(new Map());

  // `busy` disables the CTA only after the next render — a second click in the
  // same tick still reaches submit and created a DUPLICATE brand. The ref is
  // the synchronous re-entrancy gate; `busy` is just the UI.
  const busyRef = useRef(false);

  /**
   * The URL is the authority for which panel shows; the store follows it.
   *
   * That means browser Back and Forward simply work — they are ordinary route
   * changes — and there is no popstate listener to keep in step with a second
   * copy of the same fact.
   */
  useEffect(() => {
    const wanted: 1 | 2 | 3 =
      askedStep === 'review' && slug ? 3 : askedStep === 'details' && define.name.trim() ? 2 : 1;
    if (wanted !== setupPanel) setSetupPanel(wanted);
    // A details URL with nothing typed is a cold load or a stale share. Correct
    // the address rather than leaving it lying about where the user is.
    if (askedStep === 'details' && !define.name.trim()) {
      // Landing-page handoff: ?step=details&name=<brand> arrives with the
      // name already typed in the landing hero. Adopt it instead of
      // bouncing back — the effect re-runs with the name set and the
      // details panel stands.
      const handoff = sp.get('name')?.trim();
      if (handoff) {
        updateDefine({ name: handoff });
        return;
      }
      navigate('/onboard-brand' + (then ? `?then=${encodeURIComponent(then)}` : ''), { replace: true });
      return;
    }
    // Resuming an unfinished brand — `/onboard-brand/:slug` with no step named.
    // The brand's own marker knows where its owner stopped, so the address is
    // corrected to that step rather than dropping them at the first panel with
    // their review already built and invisible. A brand that never got past the
    // setup panel has nothing durable to restore and stays where it is.
    if (slug && !askedStep) {
      const resuming = brands.find((b) => b.slug === slug);
      if (resuming && resumeStep(resuming) === 'review') {
        const qs = then ? `?step=review&then=${encodeURIComponent(then)}` : '?step=review';
        navigate(`/onboard-brand/${slug}${qs}`, { replace: true });
      }
    }
  }, [askedStep, slug, define.name, setupPanel, setSetupPanel, navigate, then, brands, sp, updateDefine]);

  /** Moves to a panel BY navigating, so history and the URL cannot disagree. */
  const goToPanel = useCallback(
    (panel: 1 | 2 | 3, brandSlug?: string) => {
      const params = new URLSearchParams();
      const step = STEP_PARAM[panel];
      if (step) params.set('step', step);
      if (then) params.set('then', then);
      const path = brandSlug ? `/onboard-brand/${brandSlug}` : '/onboard-brand';
      const qs = params.toString();
      navigate(qs ? `${path}?${qs}` : path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate, then],
  );

  const hasUploadInFlight = assets.some((a) => a.uploadStatus === 'uploading');

  const canAdvance = useMemo(() => {
    // The name is the only thing the flow ever requires.
    if (setupPanel === 1) return define.name.trim().length > 0;
    return !hasUploadInFlight;
  }, [setupPanel, define.name, hasUploadInFlight]);

  const humanActor = useMemo(
    () => ({ kind: 'human' as const, userId: userId ?? 'unattributed' }),
    [userId],
  );

  /**
   * The review's write-through.
   *
   * `project()` reads the brand into the panel; this reads the panel back out.
   * Both halves are needed or the review is a one-way mirror: everything the
   * user did to a colour, a typeface, a logo slot, a link, an uploaded file or
   * a strategy section lived only in the transient store, which Finish resets.
   *
   * Subscribing to the STORE rather than calling from each control is
   * deliberate — the panel is frozen, and a write threaded through two dozen
   * mutation sites is a write the next control silently will not have.
   */
  const writerRef = useRef<ReviewWriter | null>(null);
  const writerBrandRef = useRef<string | null>(null);
  const writerFor = useCallback(
    (b: Brand): ReviewWriter => {
      if (writerRef.current && writerBrandRef.current === b.id) return writerRef.current;
      writerBrandRef.current = b.id;
      writerRef.current = createReviewWriter({
        brandId: b.id,
        // The store's copy is the live one, but it is not populated the instant
        // a brand is created — and the very first reconcile runs then.
        brand: () => useBrandStore.getState().list.find((x) => x.id === b.id) ?? b,
        updateBrand: (id, patch) => updateBrand(id, patch as never),
        actor: { kind: 'human', userId: userId ?? 'unattributed' },
        onItemError: (id, reason) => updateAsset(id, { uploadStatus: 'error', sub: reason }),
      });
      return writerRef.current;
    },
    [updateBrand, updateAsset, userId],
  );

  /**
   * Reads the brand back and re-projects it onto the review.
   *
   * The sentinel list is read from the STORE, not from the `b` passed in: `b` is
   * usually the record as created, and understanding retires sentinels through a
   * separate write. Projecting against the stale copy treated a real extracted
   * colour as a stand-in and the Colors section rendered empty while the brand
   * held #231F20.
   */
  const refresh = useCallback(async (b: Brand) => {
    const canonical = await brandRepository().getById(b.id);
    if (!canonical) return;
    const live = useBrandStore.getState().list.find((x) => x.id === b.id) ?? b;
    const origins = readOnboardingState(live)?.websiteScan?.origins ?? websiteOriginsRef.current;
    setProjection(
      project(canonical, useV4Store.getState().assets, placeholderPaths(live), artworkRef.current, origins),
    );
  }, []);

  /**
   * Writes whatever the review currently says, and re-reads the brand after.
   *
   * The re-read is what keeps the projection honest: a value written here comes
   * back through `project()` on the next pass, so the two can never disagree
   * about what the brand holds.
   */
  const persistReview = useCallback(async () => {
    const b = brand;
    if (!b) return;
    const store = useV4Store.getState();
    const notSaved = await writerFor(b).persist({
      items: store.assets,
      aboutSections: store.aboutSections,
      primaryColorId: store.primaryColorId,
      // The panel offers a pairing when the brand brought no typeface. That is
      // the product's suggestion, not the user's choice, and it must not be
      // written as one.
      suggestedFonts: store.assets
        .filter((a) => a.kind === 'font' && a.sub === SUGGESTED_FONT_SUB)
        .map((a) => a.name),
    });
    if (notSaved.length) {
      toast.warning(`Couldn't save ${notSaved.slice(0, 2).join(' and ')}.`, {
        description: 'Everything else is here.',
      });
    }
    await refresh(b);
  }, [brand, writerFor, refresh]);

  /**
   * Every change in the review is a write.
   *
   * Debounced, because a colour picker emits a change per drag frame and a
   * palette shuffle replaces five swatches in five store actions — one write per
   * frame would be dozens of round trips for a single decision. The delay is
   * short enough that leaving the panel cannot outrun it, and Finish waits for
   * the queue regardless, so nothing depends on the timing.
   */
  useEffect(() => {
    if (setupPanel !== 3 || !brand) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void persistReview(), 400);
    };
    const unsubscribe = useV4Store.subscribe(schedule);
    // Once on arrival, not only on change. The projection effect that places
    // the classifier's logo slots lives in the CHILD panel, and a child's
    // effects run before the parent's — so those writes happen before this
    // subscription exists. Waiting for the next change meant a user who
    // touched nothing finished with an empty logo system.
    schedule();
    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, [setupPanel, brand, persistReview]);

  /**
   * Resume: `/onboard-brand/:slug?step=review` after a reload.
   *
   * The brand is the durable half of this flow, so a review URL can be restored
   * — the values are on the record, and the projection reads them back. What
   * cannot be restored is the transient upload list, so the logo board comes
   * back empty; the Library still holds the files.
   */
  useEffect(() => {
    if (!slug || brand?.slug === slug) return;
    const found = brands.find((b) => b.slug === slug);
    if (!found) {
      // Depends on `brands`, not just the slug: on a cold load the store is
      // still empty when this first runs, and without the list as a dependency
      // the effect never fired again — the review rendered its shell with
      // nothing in it.
      void useBrandStore.getState().loadAll();
      return;
    }
    setBrand(found);
    // The name lives on the brand; the transient store does not survive a
    // reload, so take it back from the record rather than showing a blank
    // brand bar.
    updateDefine({ name: found.name });
    void refresh(found);
  }, [slug, brand?.slug, brands, refresh, updateDefine]);

  // ── Continue from the setup panel ──────────────────────────────────
  const beginUnderstanding = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      // The website is whatever the dropzone's URL pill captured — it is
      // optional and stays optional. Recognised from the URL rather than from a
      // `socialPlatform` marker: the pill does not set one, so asking for
      // `=== 'website'` found nothing and the address the user typed never
      // became the brand's.
      // The pill wins; an address found in the description is read only when
      // there is no pill and the user did not dismiss it. Whichever it is
      // becomes the brand's website.
      const store0 = useV4Store.getState();
      const target = scanTarget(store0.assets, store0.define.description, store0.define.ignoredSite);
      targetRef.current = target;
      signalsRef.current = createStageSignals();
      const website = target?.url ?? websiteOf(store0.assets);
      const created = await createTheBrand(
        createBrand as never,
        updateBrand as never,
        {
          name: define.name,
          description: define.description ?? '',
          ...(website ? { website } : {}),
        },
      );
      setBrand(created);

      // Material was held while there was no brand to attach it to. It goes to
      // the Library now — before the review, so what the review shows is what
      // the Library holds. Through the SAME writer the review uses, so there is
      // one path that stores a file and one memory of what it stored.
      const store = useV4Store.getState();
      await writerFor(created).persist({
        items: store.assets,
        aboutSections: store.aboutSections,
      });

      setProcessing(true);
    } catch (err) {
      busyRef.current = false;
      setBusy(false);
      /*
       * Log the REAL error.
       *
       * Both branches below replace it with a sentence for the user, which is
       * right — but nothing kept the original, so a failed brand creation left
       * no evidence anywhere and the only way to diagnose one was to guess.
       * The friendly message stays; the cause goes to the console.
       */
      console.error('[onboarding] createBrand failed', err);
      const failure = createFailureMessage(err);
      toast.error(failure.title, { description: failure.description });
    } finally {
      setBusy(false);
    }
  }, [createBrand, updateBrand, define, updateAsset]);

  /**
   * Pulls the palette out of the artwork the user brought.
   *
   * Runs BEFORE interpretation, which is the whole point: the review used to
   * show a single colour because extraction lived in the review panel's own
   * mount effect and therefore happened after understanding had already
   * decided the brand's palette from nothing.
   *
   * Capped at five. A brand has a palette, not a swatch library, and every
   * extra swatch past that is noise the user has to delete.
   */
  const extractColours = useCallback(async () => {
    const store = useV4Store.getState();
    if (store.assets.some((a) => a.kind === 'color')) return;
    const images = store.assets.filter((a) => a.kind === 'image' && a.previewUrl && !a.generated);
    // The LOGO is where a brand's colours are decided. A photograph on the same
    // upload is full of colours the brand never chose — sky, skin, a wall — and
    // reading those first is how a yellow-and-black brand came back blue.
    const logos = images.filter((a) => a.isLogo || a.logoSlot || a.aiLogoSlot);
    const artwork = (logos.length ? logos : images).slice(0, 3);
    if (!artwork.length) return;

    const found: string[] = [];
    for (const img of artwork) {
      if (found.length >= 5) break;
      try {
        for (const hex of await extractDominantColors(img.previewUrl as string, 6)) {
          const normalised = normalizeHex(hex);
          if (!normalised || found.includes(normalised)) continue;
          found.push(normalised);
          if (found.length >= 5) break;
        }
      } catch {
        /* one unreadable image costs its own colours, never the batch */
      }
    }

    // Colours read from artwork the scan brought are the website's colours:
    // they rank as website evidence, below anything the user uploaded.
    const fromSite = artwork.every((a) => a.origin === 'website');
    found.forEach((hex, i) => {
      store.addAsset({
        id: genId(),
        name: hex,
        sub: i === 0 ? 'Primary' : fromSite ? 'From your website' : 'Extracted',
        kind: 'color',
        value: hex,
        previewUrl: null,
        uploadStatus: 'done',
        uploadProgress: 1,
        ...(fromSite ? { origin: 'website' as const } : {}),
      });
    });
  }, []);

  /**
   * The real work the processing screen observes. It observes nothing back.
   *
   * The website scan and the user's own material run CONCURRENTLY: the site is
   * fetched while uploads are fingerprinted and their colours read, and
   * neither waits on the other. Every stage of the moment ends on a real
   * event from this function; the screen's pacing can only slow the
   * narration, never the work.
   */
  const runUnderstanding = useCallback(async () => {
    if (!brand) return;
    const started = performance.now();
    const signals = signalsRef.current ?? createStageSignals();
    signalsRef.current = signals;
    const target = targetRef.current;

    // Fingerprint the artwork first: everything downstream — duplicate folding,
    // slot assignment, the logo count — depends on knowing which pictures are
    // the same picture, and filenames do not say.
    const fingerprint = async () => {
      const images = useV4Store.getState().assets.filter((a) => a.kind === 'image' && a.previewUrl);
      for (const img of images) {
        if (artworkRef.current.has(img.id)) continue;
        artworkRef.current.set(img.id, await readArtwork(img.previewUrl as string));
      }
    };
    const local = (async () => {
      await fingerprint();
      await extractColours();
    })();

    let scan: ScanRunResult | null = null;
    if (target) {
      scan = await runScan(
        {
          brandId: brand.id,
          brandName: brand.name,
          url: target.url,
          description: define.description,
          existing: () => useV4Store.getState().assets,
          addItem: (item) => useV4Store.getState().addAsset(item),
          signals,
          genId,
        },
        { scan: defaultScanDeps() },
      );
    }
    await local;
    // Scraped artwork is fingerprinted exactly like an upload. Its colours are
    // read only when the user's own logos yielded none — they come first.
    if (scan?.scraped.logos) {
      await fingerprint();
      await extractColours();
    }

    const items = useV4Store.getState().assets;
    const liveBefore = useBrandStore.getState().list.find((x) => x.id === brand.id) ?? brand;
    const { understanding, notSaved, businessWritten } = await understand(
      brand,
      items,
      updateBrand as never,
      define.description,
      define.descriptionAuthorship,
      scan?.evidence ? { websiteEvidence: scan.evidence, websiteInference: scan.inference } : undefined,
      readOnboardingState(liveBefore)?.websiteScan?.facts,
    );

    if (notSaved.length) {
      toast.warning(`Couldn't save ${notSaved.join(' and ')}.`, {
        description: 'Everything else is here.',
      });
    }

    // Fold redundant copies of the same artwork HERE, while the review does not
    // yet exist. Doing it in the panel raced its own logo router — the router
    // places any logo it can see on mount, so a copy removed a moment later had
    // already been handed a slot, and six uploads of three marks still drew six
    // tiles.
    const logos = classifyLogos(items, artworkRef.current);
    const redundant = logos.groups.flatMap((g) => g.variants.map((v) => v.id));
    for (const id of redundant) useV4Store.getState().removeAsset(id);

    const answered = countStrategyAnswers(understanding);
    signals.resolve('site-profile', target && answered ? { label: 'Profile', value: `${answered} of 11 answered` } : null);

    setFindings(
      findingsFrom({
        logoGroups: logos.groups.length,
        logoVariants: redundant.length,
        colors: understanding.proposals.filter((p) => p.corePath.startsWith('colors.')).length,
        typeface: groupFontFamilies(items)[0]?.family,
        industryLabel: labelOf('industry', understanding.business.industry),
        fileCount: items.filter((a) => a.kind !== 'color').length,
      }),
    );

    if (target && scan) {
      // The marker keeps what the scan did — counts, codes, page names and
      // timings, never copy — so the review's origin lines survive a reload
      // and a rescan can say what changed.
      const live = useBrandStore.getState().list.find((x) => x.id === brand.id) ?? brand;
      const origins = understanding.websiteOrigins;
      const summary: WebsiteScanSummary = {
        url: target.url,
        status: scan.outcome.status,
        pagesRead: scan.evidence?.crawl.pagesRead ?? 0,
        problems: scan.outcome.problems.map((p) => ({ code: p.code, ...(p.page ? { page: p.page } : {}) })),
        ...(Object.keys(origins).length ? { origins } : {}),
        ...(Object.keys(businessWritten).length ? { facts: businessWritten } : {}),
        ai: {
          calls: scan.enrichment?.calls ?? 0,
          ...(scan.enrichment ? { tier: scan.enrichment.routing.tier, reason: scan.enrichment.routing.reason, ms: Math.round(scan.enrichment.ms) } : {}),
          ...(scan.enrichment?.skipped ? { skipped: scan.enrichment.skipped } : {}),
        },
        timing: {
          ...(scan.timing.firstEventMs !== undefined ? { firstEventMs: Math.round(scan.timing.firstEventMs) } : {}),
          scanMs: Math.round(scan.timing.scanMs),
          totalMs: Math.round(performance.now() - started),
        },
        at: new Date().toISOString(),
      };
      try {
        await updateBrand(brand.id, { onboarding: withWebsiteScan(readOnboardingState(live), summary) });
      } catch {
        /* the values are on the brand; losing the summary costs an origin line, not the work */
      }
      websiteOriginsRef.current = origins;
      scanReportRef.current = scan.report;
      setScanReport(scan.report);
      // Telemetry: numbers only. What the site said stays on the brand.
      console.debug('[website-scan]', {
        host: scan.report.host,
        status: summary.status,
        pages: summary.pagesRead,
        requests: scan.evidence?.crawl.requests,
        bytes: scan.evidence?.crawl.bytes,
        scraped: scan.scraped,
        ai: summary.ai,
        timing: summary.timing,
      });
    }

    signals.resolve('site-saving', null);
    await refresh(brand);
    signals.resolveAll();
  }, [brand, updateBrand, refresh, define.description, define.descriptionAuthorship, extractColours]);

  /** Re-runs the scan from the review. Confirmed values are never touched. */
  const retryScan = useCallback(() => {
    if (!brand || !targetRef.current) return;
    signalsRef.current = createStageSignals();
    scanReportRef.current = null;
    setScanReport(null);
    setFindings({});
    setProcessing(true);
  }, [brand]);

  /**
   * Records that the user is standing on the review.
   *
   * Until this is written the brand's marker still says `setup`, so leaving
   * without finishing sent the user back to a blank name panel while a fully
   * built review sat on the record. The marker is read LIVE from the store
   * rather than from the `brand` captured at create time — understanding has
   * written to it in between, and a stale copy would put the placeholders back.
   */
  const recordAtReview = useCallback(
    async (b: Brand) => {
      const live = useBrandStore.getState().list.find((x) => x.id === b.id) ?? b;
      try {
        await updateBrand(b.id, { onboarding: atStep(readOnboardingState(live), 'review') });
      } catch {
        // Losing your place is a nuisance; blocking the review over it is worse.
      }
    },
    [updateBrand],
  );

  // ── Open my brand ──────────────────────────────────────────────────
  const finish = useCallback(async () => {
    if (!brand || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      /*
       * Flush before finishing.
       *
       * Not a commit pass — every one of these values was already written when
       * the user changed it, and re-running the reconciler against an unchanged
       * brand writes nothing at all. It exists for the last four hundred
       * milliseconds: a user who edits a colour and immediately presses the
       * button would otherwise have the debounce cancelled by `reset()` below,
       * losing exactly the edit they made last.
       */
      await persistReview();

      const report = await finishOnboarding({
        brand,
        live: (id) => useBrandStore.getState().list.find((b) => b.id === id),
        updateBrand: async (id, patch) => {
          await updateBrand(id, patch);
        },
        context: container.get<IBrandContextService>(SERVICE_KEYS.BRAND_CONTEXT),
      });
      // Never report success for something we did not store.
      if (report.notSaved.length) {
        toast.warning(`Couldn't save ${report.notSaved.join(' and ')}.`);
      }
      useV4Store.getState().reset();
      // The brand list is what Setup renders from, and every write above went
      // through the repository or the store's own update. Re-read so the page
      // being navigated to opens on the finished brand rather than the copy the
      // store happened to be holding.
      await useBrandStore.getState().loadAll();
      navigate(destinationAfterFinish(brand.slug, then));
    } catch {
      busyRef.current = false;
      setBusy(false);
      toast.error("Couldn't finish just now. Nothing was lost — try again.");
    }
  }, [brand, updateBrand, navigate, then, persistReview]);

  const goNext = () => {
    if (setupPanel === 1) goToPanel(2);
    else if (setupPanel === 2) void beginUnderstanding();
    else void finish();
  };

  const goBack = () => {
    if (setupPanel > 1) navigate(-1);
  };

  const createHref = then ? `/onboard-brand/create?then=${encodeURIComponent(then)}` : '/onboard-brand/create';
  const logoHref = then ? `/onboard-brand/logo?then=${encodeURIComponent(then)}` : '/onboard-brand/logo';
  const inventHref = then ? `/onboard-brand/invent?then=${encodeURIComponent(then)}` : '/onboard-brand/invent';
  const meta = PANEL_META[setupPanel];

  // ── The processing moment ──────────────────────────────────────────
  if (processing && brand) {
    const items = useV4Store.getState().assets;
    const stages = planStages({
      brandName: brand.name,
      hasText: Boolean(define.description?.trim()),
      hasBrief: looksLikeBrief(define.description ?? ''),
      website: targetRef.current?.url,
      items,
      results: () => findings,
      ...(targetRef.current && signalsRef.current ? { awaitStage: signalsRef.current.promiseFor } : {}),
    });
    return (
      <CosmosShell variant="setup">
        <div className="container">
          <UnderstandingStage
            brandName={brand.name}
            stages={stages}
            work={runUnderstanding}
            onDone={() => {
              setProcessing(false);
              busyRef.current = false;
              const r = scanReportRef.current;
              if (r?.status === 'failed') {
                toast.warning(`We couldn't reach ${r.host}`, {
                  description: 'Your brief and uploads are here. Everything else can wait for the site.',
                  action: { label: 'Try again', onClick: retryScan },
                });
              } else if (r?.status === 'partial' && r.missedPages.length) {
                toast(`Read ${r.host} — the ${r.missedPages.join(' and ')} didn't load`, {
                  description: 'Everything else is in.',
                });
              }
              // The brand exists now, so the review gets an address that can be
              // refreshed, shared and resumed — and the marker says so, which is
              // what makes "Resume" from the dashboard land back here.
              void recordAtReview(brand);
              goToPanel(3, brand.slug);
            }}
          />
        </div>
      </CosmosShell>
    );
  }

  return (
    <CosmosShell variant="setup">
      <div className="container">
        {setupPanel !== 3 && (
          <header className="cosmos-header">
            <BrandMark />
            <h1>{HEADINGS[setupPanel].title}</h1>
            <p className="subtitle">{HEADINGS[setupPanel].subtitle}</p>
            {setupPanel === 1 && (
              <div className="flow-switches">
                {/* The second way in (2026-10-11): an owner with only a logo
                    gets the whole identity built around it. */}
                <FlowSwitch to={logoHref} prefix="Only have a logo?" emphasis="Build the brand from it" />
                <FlowSwitch to={createHref} prefix="No brand yet?" emphasis="Create one from scratch" />
                <FlowSwitch to={inventHref} prefix="Only have a name?" emphasis="Let us invent it" />
              </div>
            )}
          </header>
        )}

        {setupPanel === 1 && (
          <SetupPanel key="name" part={1} onSubmit={() => canAdvance && goNext()} />
        )}
        {setupPanel === 2 && <SetupPanel key="details" part={2} />}
        {setupPanel === 3 && scanReport && (
          <ScanNotice report={scanReport} onRetry={retryScan} onAddCredits={() => navigate('/settings?tab=plan')} />
        )}
        {setupPanel === 3 && (
          <UploadsReviewPanel
            key="uploads"
            brandId={brand?.id}
            projection={projection}
            actor={humanActor}
            onChanged={() => brand && void refresh(brand)}
          />
        )}

        <FooterCTA
          caption={meta.caption}
          label={busy ? (setupPanel === 3 ? 'Opening…' : 'Setting up…') : meta.label}
          onClick={goNext}
          disabled={!canAdvance || busy}
          onBack={setupPanel > 1 ? goBack : undefined}
          backDisabled={busy}
        />
      </div>
    </CosmosShell>
  );
}


/** How many of the eleven Brand Strategy answers the pass produced. */
function countStrategyAnswers(u: Understanding): number {
  const core = new Set(
    u.proposals
      .map((p) => p.corePath)
      .filter((p) =>
        ['strategy.summary', 'strategy.targetAudience', 'strategy.positioning', 'strategy.mission', 'strategy.personality', 'voice.tone', 'visualStyle.descriptors', 'strategy.values'].includes(p),
      ),
  );
  const business = ['industry', 'description', 'tagline'].filter((k) => u.business[k as keyof typeof u.business]).length;
  return core.size + business;
}
