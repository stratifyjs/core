# Stratify

**Stratify** is an architectural framework built on [**Fastify**](https://fastify.dev/) that introduces clear structural boundaries and a robust **Dependency Injection** system.
Applications are defined through **modules, providers, controllers, hooks, installers, and adapters**, while maintaining Fastify’s performance and encapsulation model.

The suffix _-ify_ acknowledges its Fastify heritage, and _strata_ expresses its guiding principle of modular layering and clear separation of concerns.

Stratify remains fully compatible with the Fastify ecosystem.

Read the documentation here: https://stratifyjs.github.io/

## Contributing

Start with [AGENTS.md](AGENTS.md) for repository conventions and the relevant
development skills in [`.agents/skills/`](.agents/skills/). The guidance lives
in this repository and can be read directly by contributors or their coding
tools, even if those tools do not discover skills automatically.

The bundled Fastify, Node.js and TypeScript Magician skills come from
[Matteo Collina's skills](https://github.com/mcollina/skills); their original
MIT license notices are retained. Their references are preserved, with only
local compiler alignment.
