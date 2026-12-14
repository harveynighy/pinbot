# Contributing to PinBot

Thanks for helping. PinBot is in early development, so it's worth
opening an issue to talk about a change before you start on it.

## Licence of contributions

PinBot is licensed under AGPL-3.0-only. When you contribute, you agree
that your contribution is licensed under the same terms. There is no
contributor licence agreement (CLA) to sign.

The one exception is the WordPress plugin, which is licensed
GPL-2.0-or-later so that it works with WordPress. Contributions to the
plugin are licensed the same way.

## Sign off your commits

Every commit needs a `Signed-off-by` line. It confirms that you wrote
the change, or have the right to submit it, under the
[Developer Certificate of Origin](https://developercertificate.org/).

Add it with `-s`:

```bash
git commit -s -m "Fix the pin position on scrolled pages"
```

The line uses the name and email from your Git config. A check on each
pull request fails if any commit is missing it.

Forgot? Fix the last commit with `git commit --amend -s --no-edit`, or
every commit on your branch with `git rebase --signoff main`, then
force-push your branch.

## Pull requests

- Keep each pull request to one change.
- Say what it changes and why, and link the issue.
- Make sure the checks pass.

How to set up a development copy will be added here once there is
code to run.
