import { useEffect, useState } from "react";
import type { Asset } from "../../shared/model";
export function useAsset(asset: Asset | undefined) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl("");
    if (asset)
      window.comics
        .readAsset(asset)
        .then((s) => {
          if (active) setUrl(s);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [asset?.id, asset?.path]);
  return url;
}
