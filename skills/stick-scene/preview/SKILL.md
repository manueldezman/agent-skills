---
name: stick-scene-preview
description: Record a stick-scene into a short looping preview for an index row, a hover card, or a project banner. Use when the scene already exists and you need a still and an animated WebP that show it, when a preview has a ground line, a floor strip, or empty space under the drawing, or when the hover card must show motion without mounting the scene runtime.
---

# Stick scene preview

A preview is a recording of a scene, not a new scene. It follows the drawing, and it breaks the rules that a live scene follows.

## Rules

1. No stage. Turn the ground line and the floor band off. The backdrop is plain white and does not follow the page theme.
2. No reserved space. Do not keep the bottom band that a live scene uses for feet, shadows, and props. Crop to the pixels that the scene actually draws.
3. Space for a character only when the character uses it. Take the union of the drawn content over the whole loop. A figure that walks to the bottom edge keeps that space because the figure fills it. A scene without a figure leaves no gap.
4. Centered on both axes. The white padding above and below is equal, and so is the padding left and right.
5. One crop for the still and the loop. Both come from the same content union, so the card does not jump when the still swaps to the animation.
6. No clever timing. Record at a fixed step, loop at the end, and keep the scene's own duration. The preview shows what the scene does, not a new edit of it.

## Do not

- Do not redraw, retime, or simplify a scene for the preview. If the preview reads badly, the scene is the problem. Fix the scene only with the approval of the user.
- Do not add a border, shadow, caption, or ground line in the recording. The card supplies its own frame.
- Do not crop to one frame. A prop or a figure that enters late will clip.

## Build

The scripts sit next to this file. `SKILL_DIR` is the folder that holds this file.

1. Record the frames with the ground and floor off.

   ```sh
   NODE_PATH=<scratch>/node_modules node <SKILL_DIR>/scripts/record.mjs \
     --src path/to/scenes.js --out /tmp/preview-frames \
     tui-vs-cli form-validation
   ```

   Each scene writes `f_000.png` and up, at 380 by 230 and 15 fps, for one full play.

2. Fit each scene to the frame and center it.

   ```sh
   python3 <SKILL_DIR>/scripts/fit.py \
     --frames /tmp/preview-frames --out /tmp/preview-fitted
   ```

   The script prints the content box and the padding for each scene. Top and bottom padding differ by at most one pixel.

3. Encode the loop as an opaque WebP. Every frame becomes a full keyframe on white, so the file carries no alpha channel.

   ```sh
   python3 <SKILL_DIR>/scripts/encode.py \
     --frames /tmp/preview-fitted/<id> --out <id>.webp
   ```

   Do not use a plain `ffmpeg -c:v libwebp_anim` call here. That encoder stores the unchanged part of each frame as transparent pixels. Browsers composite it on the stored background, but the file still has an alpha channel, and other viewers show a transparent background.

4. Make sure that the content sits in the middle before you ship. Run `fit.py` again with `--check` on the fitted frames, or read the printed padding.

## Still and loop in the card

Show the still first, then swap in the WebP on hover. Keep the animated file hidden and `loading="lazy"` until the card is open, so a page of rows costs nothing until a reader points at one. A CSS-only swap keeps the index a server component.

## What this skill is not

The parent `stick-scene` skill owns the drawing, the metaphor, the motion check, and the approval of the scene. This skill owns only the framing and the encoding of the recording. A preview that needs a change to the drawing is a scene task, and it goes back to the parent workflow.
