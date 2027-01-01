<p align="center">
  <img src="web/public/logo.svg" width="76" alt="Eclipse logo" />
</p>

<h1 align="center">Eclipse 2.0</h1>

<p align="center">
  <strong>The context layer for your team and AI agents.</strong><br/>
  Chat, search, agents and actions over your own knowledge — inside your environment.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/static/v1?label=license&message=MIT&color=blue" alt="License: MIT" /></a>
  <img src="https://img.shields.io/static/v1?label=version&message=2.0.0&color=blue" alt="Version 2.0.0" />
  <img src="https://img.shields.io/static/v1?label=deploy&message=Docker%20%7C%20Kubernetes&color=blue" alt="Docker and Kubernetes deployments" />
</p>

> LLMs know everything public. Eclipse is about everything that isn't — your team's documents, tools and history, permissioned and ready to reason over. Not an AI new hire; an AI coworker.

**Eclipse** is the knowledge and context layer for your team and AI agents. It connects to the applications your organization already uses, indexes their knowledge along with its permissions, and makes it instantly available to LLMs — so answers come from *your* ground truth, not just the public web.

Beyond search, Eclipse gives agents web search, secure code sandboxes, skills, MCP actions and more, through one fast, modern interface.

## What's new in Eclipse 2.0

Eclipse 2.0 is a ground-up revamp of the product experience:

- **A rebuilt interface** — a calmer, faster chat workspace with streaming answers, a streamlined sidebar, command-menu search (⌘K) and a design system built for dense, daily AI work.
- **Agents as first-class citizens** — custom agents with their own knowledge subsets, instructions and tools, plus deep-research flows for multi-step questions.
- **Everywhere you work** — web and desktop apps, a mobile app, Slack and Discord bots, an embeddable widget, a Chrome extension and an MCP server for external agents.
- **Serious about teams** — SSO and provisioning, role-based access, usage analytics and query history, with self-hosted deployments that keep data in your VPC or datacenter.

## Quick start

Eclipse runs self-hosted with Docker or Kubernetes. See the [deployment guide](deployment/README.md) to get a Standard or Lite instance running, and browse the [documentation](documentation/) for configuration and administration.

---

## How Eclipse works

Eclipse builds a representation of knowledge across all connected sources. It pulls in documents along with their metadata and permissions, ingests them, and keeps the result instantly queryable — so any downstream use case (chat, agents, MCP tools) starts from structure, not raw scraping.

Compared with MCP-only and index-free approaches, that means more reliable, lower-latency and lower-cost context for every query, whether it's a simple lookup or a complex research task. Instead of an agent coordinating dozens of searches and burning thousands of tokens, Eclipse fetches from its internal representation instantly and filters down to the most relevant ground truth.

## ⭐ Features

- **🔍 Agentic RAG:** best-in-class search and answer quality from a hybrid index plus a custom agent harness tuned for information retrieval.
- **🔬 Deep Research:** in-depth reports with a multi-step research flow.
- **🤖 Custom Agents:** agents with unique subsets of knowledge, custom instructions, and the ability to take actions.
- **🌍 Web Search:** augment internal knowledge with live web search — Serper, Google PSE, Brave, SearXNG and others, with an in-house crawler plus Firecrawl/Exa support.
- **▶️ External Actions & MCP:** agents that act in external applications to complete tasks end to end.
- **💻 Secure Sandbox:** execute code and work with intermediate artifacts in a sandbox for complex workflows.
- **📄 Artifacts:** generate documents, graphics and other downloadable artifacts.
- **🎙️ Voice Mode:** talk to Eclipse with text-to-speech and speech-to-text.

Eclipse supports all major LLM providers — self-hosted (Ollama, LiteLLM, vLLM, …) and proprietary (Anthropic, OpenAI, Gemini, …) alike.

---

## Security and data processing

When you connect your organization's knowledge, that sensitive IP has to be protected from leaks — external *and* internal. Eclipse is built for that:

![Eclipse architecture: everything runs inside your environment](.github/assets/architecture.png)

Eclipse provides an air-gappable, self-hosted deployment where the document index, database and processing all happen inside a self-contained set of services in your environment. You choose the embedding model and LLM provider — both can run locally — and fine-grained permissions travel with the knowledge, wherever it's queried from.

---

## Access Eclipse from anywhere

The same security model and fine-grained permissions apply no matter where the question comes from:

- **Web and desktop app** — ask questions, work with Eclipse agents, and everything else in the feature list above.
- **Mobile app** — the same workspace, from your pocket.
- **Slack and Discord bot** — answers directly in Slack or Discord, from a bot connected to your org's knowledge.
- **MCP server** — point Claude Code, OpenCode, Codex or any MCP client at Eclipse; your agents get company context with the same access controls as the person running them.
- **Chrome extension** — query Eclipse from any tab, with context from the current page.
- **Embeddable widget** — add Eclipse functionality to your own app or website.

---

## 🚀 Deployment modes

Eclipse supports Docker, Kubernetes, and Helm/Terraform deployments, with guides for major cloud providers in the [deployment documentation](deployment/README.md). There are two modes:

#### Standard

The complete feature set, recommended for serious users and larger teams. On top of Lite it adds:

- Vector + keyword index for RAG.
- Background containers running job queues and workers that sync knowledge from connectors.
- AI model inference servers for the deep-learning models used in indexing and inference.
- Performance optimizations for large-scale use via in-memory cache (Redis) and a blob store (MinIO).

#### Lite

A lightweight AI chat UI: a less complex stack needing under 1GB of memory, without document indexing. Ideal if you want to try the Eclipse UI quickly, or your team only needs Chat UI and Agents.

---

## 🏢 For teams and organizations

Eclipse is built for teams of all sizes, from individual researchers to the largest global enterprises:

- 👥 **Collaboration:** share chats and agents with other members of your organization.
- 🔐 **Single sign-on:** Google OAuth, OIDC or SAML, with group syncing and user provisioning via SCIM.
- 🛡️ **Role-based access control:** RBAC for sensitive resources such as agents and actions.
- 📊 **Analytics:** usage graphs broken down by teams, LLMs or agents.
- 🕵️ **Query history:** audit usage to ensure safe adoption across your organization.
- 💻 **Custom code:** run custom code to remove PII, reject sensitive queries or run custom analysis.
- 🎨 **Custom branding:** make Eclipse unmistakably yours — custom naming, icons, banners and more.

## 📚 Licensing

Eclipse 2.0 is released under the MIT License — see [LICENSE](LICENSE) for the full text and [docs/NOTICES.md](docs/NOTICES.md) for third-party notices. The core feature set for RAG, AI Chat, Agents and Actions is covered there, freely, for everyone.

## 💡 Contributing

Eclipse is built in the open, and contributions are welcome. Please check out the [Contribution Guide](CONTRIBUTING.md) for details, and file questions or bug reports on [GitHub Issues](https://github.com/AbhiForks/Eclipse-LLM/issues).

---

<p align="center">
  <strong>Eclipse 2.0</strong> — your knowledge, your agents, your environment.
</p>
