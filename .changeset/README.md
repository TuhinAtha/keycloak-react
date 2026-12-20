# Changesets

Each file in this folder describes one change and the version bump it needs. Add one to every pull request that changes the package:

```sh
npx changeset
```

When pull requests are merged into `main`, the release workflow collects these files into a "Version Packages" pull request. Merging that pull request publishes the release. See [Releasing](../README.md#releasing) in the main README.
