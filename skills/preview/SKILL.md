---
name: preview
description: Turn an article into a short storyboard preview. Create real-interface concepts, render them at full size and hover size, make a local review page, and implement only after approval.
---

# Preview

Read one article. Find its main claim. Find the facts that support it. Find any conflict in the article. Choose the beat that is easiest to show.

Make two or three concepts. Each concept must use a different composition. Use real interfaces such as windows, consoles, editors, dashboards, phone screens, forms, or panels. Use literal content from the article. Do not force a comparison when the article is not a comparison. Do not use one abstract metaphor when a real interface works.

Draw each concept in the same hand-drawn style as the existing scenes. Keep the scene short. Keep the camera fixed. Keep objects stable between frames. Show gradual movement. Do not add or remove objects without reason.

Render every concept at 380x230. Render every concept at 260 hover-card size. Render on opaque white. Remove alpha. Keep all corners white. Remove black background areas. Remove floor and ground lines. Use one centered crop for still and loop. Keep the scene readable at both sizes.

Put all concepts on one local review page. Show the full-size loop. Show the hover-size loop. Show a still. Number the concepts. Keep scratch files outside the repo.

Wait for approval. The user picks a concept or asks for changes. Render changed concepts again. Implement only after approval.

On implementation, add the approved scene. Register its scene id. Add `StickScene` at the top of the article. Generate hover still PNG. Generate hover animated WebP. Render from the final scene. Keep output at 380x230. Fit content to one centered crop. Check still and loop output. Check output at 380x230 and at 260. Check duration. Check loop. Check no black areas. Check no alpha. Check white corners.

For article pages, use `Heading`, `CodeBlock`, `StickScene`, `MobileTableOfContents`, `TableOfContents`, `RecentPosts`, `PageActions`, `ShareButtons`, `buildBlogMetadata`, and `getBlogPost`. Build a table of contents from real headings. Render local images in repo. Keep remote image URLs unchanged. Render remote images as they are. Do not download remote images. Copy only new image files into `public`. Add optional `canonical` metadata when an original page exists. `alternates.canonical` points to `canonical ?? href`.

Keep hover still first. Swap to animated WebP on hover. Keep `loading="lazy"`. Keep `BlogIndex` as a server component. Render titles without type prefixes. Keep `type` data.

Reusable rendering scripts are in the `stick-scene/preview/scripts` folder next to this skill folder. Use `record`, `fit`, and `encode` when available. In this environment, use the scratch renderer when the shared recorder has no template. Make sure that `naturalWidth > 0` for rendered images.
