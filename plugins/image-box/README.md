# Floating image boxes

Write an Obsidian callout with a single image. The title becomes the caption:

```md
> [!image-right] A caption for the picture
> ![[folder/photo.jpg|A description of the image]]

The text alongside the box wraps around it.
```

Use `image-left` to float left. PNG, JPEG and WebP images get a 720-pixel-wide WebP thumbnail; clicking opens the original. GIF, SVG and other local formats keep the original image (no generated thumbnail). External URLs and boxes without exactly one image remain ordinary callouts. On small screens boxes stack above the text. Captions are plain text. Changes are applied when Quartz rebuilds.
