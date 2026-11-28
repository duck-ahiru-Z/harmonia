"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const ID = "G-RQ7XD43X2Q";
const HOST = "harmonia-sage-three.vercel.app";
const TITLE = "Harmonia";
const ROUTES: readonly (readonly [string, string])[] = [["^/$","/"]];
const KEY = "ahiru-tools-analytics-disabled";
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __ahiruGa4Ready?: boolean;
  __ahiruGa4LastPage?: string;
};
function browserOptOut() {
  return navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}
function optedOut() {
  try { return localStorage.getItem(KEY) === "true"; } catch { return true; }
}
function controls() {
  if (document.querySelector("[data-ahiru-analytics]")) return;
  const host = document.createElement("div");
  host.setAttribute("data-ahiru-analytics", "");
  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = [
    '<style>:host{all:initial}button,a{font:inherit}',
    '.open{position:fixed;right:8px;bottom:76px;z-index:2147483000;font:11px/1.5 system-ui,sans-serif;color:#333;background:#fff;border:1px solid #aaa;border-radius:0;padding:3px 7px;cursor:pointer}',
    'dialog{box-sizing:border-box;width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;color:#222;background:#fff;border:1px solid #555;padding:24px;font:14px/1.7 system-ui,sans-serif}dialog::backdrop{background:#0008}h2{font-size:18px;margin:0 0 12px}a{color:#1749a0}button{cursor:pointer;padding:6px 12px}.actions{display:flex;gap:8px;flex-wrap:wrap}</style>',
    '<button class="open" type="button" aria-haspopup="dialog">アクセス解析</button>',
    '<dialog aria-labelledby="privacy-title"><h2 id="privacy-title">アクセス解析について</h2>',
    '<p>利用状況の把握と改善のため、Google アナリティクス（GA4）でページ閲覧数、参照元のサイト、端末情報などを計測します。Cookieを利用し、Googleへ計測データを送信します。</p>',
    '<p>この解析設定では、入力内容、氏名、成績、画像、生成結果を送信しません。URLのクエリとフラグメント、動的ページの個別IDを除外し、広告向けの計測は無効にしています。</p>',
    '<p>この設定は、このブラウザの同じサイト内で共通です。</p><p id="status" role="status"></p>',
    '<p><a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Googleのプライバシーポリシー</a></p>',
    '<div class="actions"><button id="toggle" type="button"></button><button id="close" type="button">閉じる</button></div></dialog>'
  ].join("");
  document.body.appendChild(host);
  const dialog = shadow.querySelector<HTMLDialogElement>("dialog")!;
  const toggle = shadow.querySelector<HTMLButtonElement>("#toggle")!;
  const status = shadow.querySelector<HTMLElement>("#status")!;
  function update() {
    status.textContent = browserOptOut() ? "ブラウザの追跡拒否設定により計測は無効です。" :
      optedOut() ? "アクセス解析は無効です。" : "アクセス解析は有効です。";
    toggle.textContent = optedOut() ? "アクセス解析を有効にする" : "アクセス解析を無効にする";
    toggle.disabled = browserOptOut();
  }
  shadow.querySelector(".open")!.addEventListener("click", () => { update(); dialog.showModal(); });
  shadow.querySelector("#close")!.addEventListener("click", () => dialog.close());
  toggle.addEventListener("click", () => {
    const next = !optedOut();
    try { localStorage.setItem(KEY, String(next)); } catch {
      status.textContent = "設定を保存できませんでした。ブラウザの追跡拒否設定をご利用ください。";
      return;
    }
    (window as unknown as Record<string, unknown>)["ga-disable-" + ID] = next || browserOptOut();
    update();
    if (!next) window.location.reload();
  });
  update();
}

export default function AhiruAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (![HOST, "harmonia-art.vercel.app"].includes(window.location.hostname)) return;
    controls();
    const disabled = optedOut() || browserOptOut();
    (window as unknown as Record<string, unknown>)["ga-disable-" + ID] = disabled;
    if (disabled || !pathname) return;
    const route = ROUTES.find(([pattern]) => new RegExp(pattern).test(pathname));
    if (!route) return;
    const current = window as AnalyticsWindow;
    const canonical = window.location.origin + route[1];
    const title = TITLE + (route[1] === "/" ? "" : " | " + route[1]);
    if (current.__ahiruGa4LastPage === pathname) return;
    let referrer = "";
    try { referrer = new URL(document.referrer).origin + "/"; } catch {}
    const params = {page_location: canonical, page_referrer: referrer, page_title: title};
    current.dataLayer = current.dataLayer || [];
    current.gtag = current.gtag || function () {
      // Google tag commands require an Arguments object, not an Array.
      // eslint-disable-next-line prefer-rest-params -- gtag requires an Arguments object.
      current.dataLayer!.push(arguments);
    };
    if (!current.__ahiruGa4Ready) {
      current.__ahiruGa4Ready = true;
      current.gtag("consent", "default", {
        ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
      });
      current.gtag("js", new Date());
      current.gtag("config", ID, {
        ...params, send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false, cookie_expires: 7776000,
        cookie_flags: "SameSite=Lax;Secure"
      });
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
      document.head.appendChild(script);
    }
    current.__ahiruGa4LastPage = pathname;
    current.gtag("set", params);
    current.gtag("event", "page_view", { ...params, send_to: ID });
  }, [pathname]);
  return null;
}
