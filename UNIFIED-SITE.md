# Unified site staging

This branch is not the published site. The existing main, Blog and Art repositories remain live and are not deleted or disabled.

## Import and build

The importer pins the reviewed source commits from both project repositories and adds their complete source trees (including binary art assets) under `_sites/blog` and `_sites/art`. It must run on a clean checkout of the `unified-site` branch.

```sh
bash tools/import-sections.sh
bundle install
bash tools/build-unified-site.sh /tmp/unified-site-output
```

Use a new/empty output directory. The build produces the root, Blog and Art in one static output, but invokes Jekyll separately for each source. This keeps old date-based URLs, section-specific pagination, metadata and the independent search indexes. It copies the shared skin and header from the root at build time. The smoke test checks section URLs in the generated search indexes and basic output files; it is not a complete link or browser regression test.

## Cutover (not performed by this branch)

1. Confirm the consolidated build succeeds, inspect all existing URLs, figures, scripts and search results on a staging preview.
2. Add a GitHub Pages deployment workflow for the combined static output and change the root repository's Pages source to GitHub Actions.
3. Coordinate disabling Pages on the old Blog and Art project repositories, because those project deployments currently own the /blog and /art routes. Do not delete the repositories or their history. Keep the existing deployments available until the replacement is tested.
4. Verify the original public URLs and all three search scopes. Restore the old Pages settings if cutover fails.

The attached article is a palette reference, not an imported publication. Its external video and poster files were not supplied.
