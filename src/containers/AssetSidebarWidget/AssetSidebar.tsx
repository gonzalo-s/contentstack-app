import { useEffect, useState } from "react";
import contentstackAppSdk from "@contentstack/app-sdk";

type CSApp = Awaited<ReturnType<typeof contentstackAppSdk.init>>;

export default function AssetSidebar() {
  const [sdk, setSdk] = useState<CSApp | null>(null);
  const [assetUid, setAssetUid] = useState("");
  const [assetUrl, setAssetUrl] = useState("");
  const [altText, setAltText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [state, setState] = useState<any>({
    config: {},
    location: {},
    appSdkInitialized: false,
  });
  console.log("🚀 ~ AssetSidebar ~ state:", state);

  useEffect(() => {
    contentstackAppSdk.init().then(async (appSdk) => {
      setSdk(appSdk);
      const loc = await appSdk?.location?.AssetSidebarWidget?.getData();
      const config = await appSdk?.getConfig();

      console.log("🚀 ~ AssetSidebar ~ loc:", loc);
      setAssetUid(loc?.uid ?? "");
      setAssetUrl(loc?.url ?? "");
      setState({
        config,
        location: appSdk?.location,
        appSdkInitialized: true,
      });

      // await appSdk.location?.AssetSidebar?.frame?.updateHeight(360);
    });
  }, []);

  const generate = async () => {
    if (!assetUrl) return;
    setBusy(true);
    setStatus("Generating alt text...");
    try {
      const r = await fetch("/api/generate-alt", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ imageUrl: assetUrl }),
      });
      const j = await r.json();
      setAltText(j.altText || "");
      setStatus("Alt text generated. Review and Save.");
    } catch {
      setStatus("Generation failed");
    } finally {
      setBusy(false);
    }
  };

  const save = async (description: string) => {
    const widget = state.location?.AssetSidebarWidget;
    await widget?.setData({ description: description });
    widget?.onSave(() => {
      console.log("Asset saved with new description");
    });
  };

  return (
    <div style={{ padding: 12, fontFamily: "ui-sans-serif" }}>
      <h3>AI Alt Text</h3>
      <div style={{ fontSize: 12, opacity: 0.8 }}>
        Asset UID: {assetUid || "unknown"}
      </div>

      <button
        disabled={busy || !assetUrl}
        onClick={generate}
        style={{ marginTop: 8 }}
      >
        {busy ? "Working..." : "Generate"}
      </button>

      <textarea
        rows={3}
        value={altText}
        onChange={(e) => setAltText(e.target.value)}
        placeholder="Describe this image for accessibility"
        style={{ width: "100%", marginTop: 8 }}
      />

      <button
        disabled={busy || !altText}
        onClick={() => save(altText)}
        style={{ marginTop: 8 }}
      >
        Save
      </button>

      <div style={{ marginTop: 6, fontSize: 12 }}>{status}</div>
    </div>
  );
}
