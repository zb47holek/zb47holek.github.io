# Previous and next links

Add Obsidian wikilinks to a note's YAML frontmatter. Each field accepts one quoted wikilink or a list. Links appear after the note; absent fields produce no navigation.

```yaml
prev: "[[Folder/Previous note|Previous label]]"
next:
  - "[[Next note#Heading|Next label]]"
```

Links use Quartz's configured link resolution. Use file paths to disambiguate duplicate note names. Normal Obsidian wikilink aliases and heading or block anchors are supported.
