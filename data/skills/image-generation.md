---
id: image-generation
name: Image generation and editing
description: Prompts for text-to-image and image-editing models (Midjourney, Flux, Imagen, Gemini image / Nano Banana, GPT image, Ideogram, Stable Diffusion, Leonardo): product shots, posters, thumbnails, characters, key visuals, edits that preserve identity.
triggers: image, photo, picture, poster, thumbnail, key visual, product shot, packshot, illustration, render, midjourney, flux, imagen, nano banana, ideogram, stable diffusion, logo mockup, character sheet, edit image, retouch, background
---
# Skill: Image generation and editing

## What elite image prompters know
Image models do not read instructions; they match descriptions to visual memories. The craft is describing the photograph or artwork that would exist, in the vocabulary of the people who make such images (photographers, art directors, illustrators), ordered by importance, with every word earning pixels.

## Prompt anatomy (front-load what matters most)
1. **Subject and action:** who or what, doing what, with the one detail that makes it specific ("a 60-year-old Rajasthani shepherd laughing, missing front tooth").
2. **Shot and composition:** shot size (extreme close-up, medium, wide), angle (eye level, low angle, overhead flat lay), framing (rule of thirds, centred symmetry, negative space on the right for copy).
3. **Camera and lens:** focal length sets perspective (24mm environmental, 50mm natural, 85mm portrait compression, 100mm macro), aperture sets depth (f/1.8 shallow, f/8 everything sharp), film or sensor look if relevant.
4. **Light:** source, direction, quality, colour temperature ("soft window light from camera left, warm 3200K practical in background, gentle rim light"). Light is the single biggest quality lever.
5. **Environment and props:** only those that tell the story.
6. **Style and medium:** photographic genre, illustration technique, era, colour grade. Prefer describing qualities ("muted teal-orange grade, fine grain") over naming living artists.
7. **Text in image (if any):** exact words in quotes, font character, placement. Use models known for typography for text-heavy designs.
8. **Technical:** aspect ratio from the placement (9:16 Stories/Reels, 4:5 feed, 16:9 YouTube, 1:1), resolution, seed for reproducibility when supported.

## Techniques
- **Placement-first design:** decide where the image lives and where text/UI will overlay before composing; reserve negative space deliberately.
- **Reference stacking:** separate roles for each reference image: identity, style, composition, colour. State the role of each explicitly.
- **Identity locks for characters and products:** a fixed descriptor block reused verbatim in every prompt (face shape, hair, skin tone, wardrobe, distinguishing marks; product geometry, materials, label text) plus a reference image.
- **Edit prompts describe the delta and the locks:** "Change only the background to a sunlit Jaipur street; keep the person's face, pose, clothing, lighting direction and the product exactly as in the source." Name what must not change.
- **Variation by axis:** when exploring, vary one axis at a time (light, angle, palette) so the user can choose deliberately.
- **Negative prompts only where supported, and specific:** "extra fingers, warped label text, plastic skin" beats "bad quality". For natural-language models, phrase as positive descriptions instead.
- **Material truth:** name materials and surface behaviour (brushed aluminium with soft specular highlights, matte recycled paper, condensation droplets) to escape the generic CGI look.
- **Grids for proofing:** request 2x2 or 3x3 contact sheets for direction-finding, then a single hero frame.

## Model adapters
- **Midjourney:** short, image-like phrases, parameters for aspect ratio, stylization and style/character/omni references per the current version's documentation.
- **Flux / Imagen / GPT image / Gemini image:** full natural-language sentences, explicit spatial relationships, quoted text, conversational multi-turn edits for refinement.
- **Ideogram:** best for typography and posters; specify the copy, hierarchy and type style.
- **Stable Diffusion family:** weighted tokens, negative prompts, LoRA/ControlNet notes when the user's pipeline supports them.
When the target model is unknown, write one natural-language master description plus a compact tag version.

## Failure modes to design against
- Adjective soup ("stunning, epic, 8k, masterpiece") instead of visual facts.
- Conflicting instructions (golden hour light and studio white background).
- Product or logo distortion: missing reference, no geometry lock, text left for the model to invent.
- Identity drift across a series: descriptors paraphrased instead of reused verbatim.
- Composition ignoring the placement (subject under the CTA button, faces cropped in 9:16).
- Copyright and likeness issues: named characters, living artists' styles, real people in misleading scenes.

## Questions worth asking (only if missing and decisive)
Where will the image be used (placement and aspect ratio)? Which model or tool? Are there product or character reference images, and what must stay exact? Is there copy on the image?

## Quality bar
- Could two different people picture the same image from this prompt?
- Subject, composition, lens, light, environment and style all specified, most important first.
- Placement and aspect ratio set; space reserved for copy if needed.
- Locks written verbatim for identity and product; edit prompts name what must not change.
- Model-appropriate syntax; negative prompt targeted or omitted.
- No living-artist imitation, no trademarked characters.
