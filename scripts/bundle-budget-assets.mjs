const LOCAL_ASSET_REFERENCE = /^\/?assets\//;

/**
 * Return only local Vite asset references from the document shell.
 *
 * External scripts are rejected. The consent-gated Google tag is injected
 * by the application bundle only after a stored grant.
 */
export function readAssetsIndex(html) {
  const urls = [];

  const addAssetReference = (reference) => {
    if (LOCAL_ASSET_REFERENCE.test(reference)) {
      if (!urls.includes(reference)) urls.push(reference);
      return;
    }

    throw new Error(`invalid non-assets reference: ${reference}`);
  };

  // Parse each <link>/<script> tag as a unit and extract attributes
  // independently — attribute ORDER must not matter.
  for (const tag of html.matchAll(/<script\b[^>]*>/g)) {
    const src = tag[0].match(/\bsrc="([^"]+)"/);
    if (src) addAssetReference(src[1]);
  }
  for (const tag of html.matchAll(/<link\b[^>]*>/g)) {
    const attrs = tag[0];
    if (/\brel="modulepreload"/.test(attrs)) {
      const href = attrs.match(/\bhref="([^"]+)"/);
      if (href) addAssetReference(href[1]);
    }
  }

  if (urls.length === 0) {
    throw new Error(
      "no entry script or modulepreload assets found in dist/index.html",
    );
  }

  return urls;
}
