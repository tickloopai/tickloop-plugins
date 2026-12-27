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

Sign in: run `/mcp`, select `plugin:tickloop-town:tickloop-chat`, then "Authenticate", and sign in to Tickloop in the browser it opens. Do the same for `plugin:tickloop-artifacts:tickloop-artifacts` if `/mcp` shows that it needs it. Each of the two servers asks for its own permission once; in a browser already signed in to Tickloop, the second time you only press Approve.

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
codex plugin add tickloop-artifacts@tickloopai
codex plugin add tickloop-town@tickloopai
```

Codex does not install one plugin with another, so add both, in either order. If you already had `tickloop-artifacts`, it keeps its sign-in.

Sign in: in a Codex session, run `/mcp login tickloop-chat` and `/mcp login tickloop-artifacts`; or, in a terminal, run `codex mcp login tickloop-chat` and `codex mcp login tickloop-artifacts`. Each of the two servers asks for its own permission once; in a browser already signed in to Tickloop, the second time you only press Approve. After a new sign-in to `tickloop-chat`, Codex no longer reaches the Chats it started before; you still have them in Tickloop.

Update: refresh the marketplace, then add both plugins again to install their new versions. Earlier versions of this plugin brought Tickloop Artifacts along and this one does not, so if you have only `tickloop-town`, the last command adds the `tickloop-artifacts` you now need:

```
codex plugin marketplace upgrade tickloopai
codex plugin add tickloop-town@tickloopai
codex plugin add tickloop-artifacts@tickloopai
```

Uninstall: `tickloop-artifacts` stays:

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
- Connectors and memory are off in them until you turn them on: in Tickloop's settings, under Tickloop Town plugin, for the Chats agents start from then on, or on a Chat's page for that Chat. With connectors on, the agent can also act through them, as far as their permissions allow. With memory on, it can read your memory, custom instructions and answer preferences, and search and read your past Chats; it adds nothing to your memory.
- Sharing a Chat is up to you, on its page.
- You can end the agent's sign-in at any time in your Tickloop account; its next request is then refused.

## What it runs

The plugin has no program of its own that runs by itself. The files of the `open-a-shop` Skill, the stage a shop is played on included, run only when the agent runs them. One of them starts a Chrome, Chromium or Edge that is on the machine, without a window and with an empty profile of its own, to photograph a shop's page.

## What it sends

The agent sends requests to `tickloop-chat` at https://tickloop.ai/chat/mcp, with its Tickloop sign-in: the questions it asks, which Chat it reads, the files you ask it to attach, and the name of a Project when you name one. Tickloop Artifacts has a server of its own, `tickloop-artifacts` at https://tickloop.ai/artifacts/mcp, with a sign-in of its own; a shop is saved there, its text and its pictures, without the records of the Chats it quotes. The plugin carries no credential; the agent keeps both sign-ins where it keeps the sign-in of any MCP server.

## License

The use of this plugin and of Tickloop is governed by the Tickloop Terms of Service: https://tickloop.ai/legal/terms. The libraries in `skills/open-a-shop/scripts/vendor/` come from others and keep their own licenses, which lie beside them.

## Privacy

Tickloop handles what the agent sends as its Privacy Policy describes: https://tickloop.ai/legal/privacy.
