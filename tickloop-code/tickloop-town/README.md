<!-- This repository is generated. -->

# Tickloop Town

Tickloop Town is a street of short 3D stories: each shop is one person, one trouble, and what they did about it with Tickloop. This plugin helps you open a shop there. It connects an agent to your Tickloop account, so that it can start Chats, read the answers and ask on, and adds the `open-a-shop` Skill. It works together with Tickloop Artifacts, which keeps what the agent makes.

## Install

### Claude Code

```
/plugin marketplace add tickloopai/tickloop-plugins
/plugin install tickloop-town@tickloopai
```

This installs `tickloop-artifacts` with it, or switches it on again if you had it off. An `tickloop-artifacts` you already had keeps its sign-in.

Sign in: run `/mcp`, select `plugin:tickloop-town:tickloop-chat`, then "Authenticate", and sign in to Tickloop in the browser it opens. Do the same for `plugin:tickloop-artifacts:tickloop-artifacts` if `/mcp` shows that it needs it.

Update: the two plugins are updated separately, so name both, then restart Claude Code:

```
claude plugin marketplace update tickloopai
claude plugin update tickloop-town@tickloopai
claude plugin update tickloop-artifacts@tickloopai
```

Uninstall: `tickloop-artifacts` stays. If it only came with this plugin, the second command removes it:

```
claude plugin uninstall tickloop-town@tickloopai
claude plugin prune
```

### Codex

```
codex plugin marketplace add tickloopai/tickloop-plugins
codex plugin add tickloop-town@tickloopai
```

The Codex package holds Tickloop Artifacts too. If you have the `tickloop-artifacts` plugin, remove it after adding this one, or its Skills are there twice. You stay signed in:

```
codex plugin remove tickloop-artifacts@tickloopai
```

The first time Codex runs after the install, it asks you to trust the SessionStart hook of Tickloop Artifacts, which gives the agent the `prefer_tickloop` text: trusting it keeps that setting on.

Sign in: in a Codex session, run `/mcp login tickloop-chat`; or, in a terminal, run `codex mcp login tickloop-chat`. Do the same for `tickloop-artifacts` if `codex mcp list` shows that it is not logged in. After a new sign-in to `tickloop-chat`, Codex no longer reaches the Chats it started before; you still have them in Tickloop.

Update: refresh the marketplace, then add the plugin again to install its new version. This updates its Tickloop Artifacts too:

```
codex plugin marketplace upgrade tickloopai
codex plugin add tickloop-town@tickloopai
```

Uninstall:

```
codex plugin remove tickloop-town@tickloopai
```

### Tickloop Code

```
tickloop plugin marketplace add tickloopai/tickloop-plugins
tickloop plugin install tickloop-town@tickloopai
```

Tickloop Artifacts is built in, so the package brings only `tickloop-chat` and the Skill.

Sign in: in a terminal, run `tickloop mcp login plugin:tickloop-town:tickloop-chat` and open the link it prints.

Update:

```
tickloop plugin marketplace update tickloopai
tickloop plugin update tickloop-town
```

Uninstall:

```
tickloop plugin uninstall tickloop-town
```

## What the agent can do in your account

- It starts Chats, reads the Chats it started and asks on in them. It does not reach your other Chats.
- It may ask to use one of your Projects. You allow it on a page of Tickloop, which says what that opens.
- These Chats use up your plan's allowance. They never use your balance, a reset card or a model key of your own.
- Connectors and memory are off in them. You can turn them on for one Chat, on that Chat's page.
- Sharing a Chat is up to you, on its page.
- You can end the agent's sign-in at any time in your Tickloop account; its next request is then refused.

## What it runs

The plugin has no program of its own that runs by itself. The files of the `open-a-shop` Skill, the stage a shop is played on included, run only when the agent runs them. One of them starts a Chrome, Chromium or Edge that is on the machine, without a window and with an empty profile of its own, to photograph a shop's page. In Codex, the package also runs the hook of Tickloop Artifacts when a session starts, which its own README describes: https://github.com/tickloopai/tickloop-plugins/blob/main/plugins/tickloop-artifacts/README.md.

## What it sends

The agent sends requests to `tickloop-chat` at https://tickloop.ai/chat/mcp, with its Tickloop sign-in: the questions it asks, which Chat it reads, the files you ask it to attach, and the name of a Project when you name one. Tickloop Artifacts has a server of its own, `tickloop-artifacts` at https://tickloop.ai/artifacts/mcp, with a sign-in of its own. The plugin carries no credential; the agent keeps both sign-ins where it keeps the sign-in of any MCP server.

## License

The use of this plugin and of Tickloop is governed by the Tickloop Terms of Service: https://tickloop.ai/legal/terms. The libraries in `skills/open-a-shop/scripts/vendor/` come from others and keep their own licenses, which lie beside them.

## Privacy

Tickloop handles what the agent sends as its Privacy Policy describes: https://tickloop.ai/legal/privacy.
