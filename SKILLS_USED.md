# Skills and references used

## Agent skills

| Skill | Used for |
| --- | --- |
| `frontend-design` | Art direction, chosen to avoid template looks: whole colour-field sections in the brand palette, Bricolage Grotesque (condensed display and UI) with Fraunces (editorial body), stacked left-aligned headlines, a menu-board layout with dotted leaders, sticker-style buttons, and one signature interaction (the masala-dosa exploded view). |
| `gsap-react`, `gsap-scrolltrigger` (reference) | `useGSAP` scoping and cleanup, `contextSafe` handlers, `gsap.matchMedia` for reduced motion and breakpoints, the pinned and scrubbed ingredient timeline, and the horizontal signature reel (`containerAnimation`). |
| `gsap-plugins` (reference) | SplitText for kinetic headings, Flip for menu filtering, DrawSVG for the ordering route. |
| `gsap-performance` (reference) | Batched reads before writes, no permanent `will-change`, and profiling that led to lazy scene setup and compositor-run loops. |
| Next.js docs: view transitions (`node_modules/next/dist/docs/`) | The menu-to-dish shared-element transition with React's `<ViewTransition>`. |
| `security-and-hardening` (reference) | The checklist behind the security model in ARCHITECTURE.md. |
| `webapp-testing` (reference) | Structure of the Playwright suite. |

Skill instructions were read before use. No third-party skill scripts were run, and no environment variables or project data were passed to any skill. `npx skills add vercel-labs/agent-skills` was run at the owner's request and installed Vercel's skills into `.claude/skills/`; none of them was needed for the motion work. One skill named in the brief, "impeccable", is not installed and was not used.

## Reference sites

The three reference sites (Bigger Burgers, Garlic'n Lemons, Sweetgreen) were analysed for patterns only. **Limitation:** only their rendered text could be fetched, so CSS, fonts, colours and assets were not inspected. Nothing was copied: no layout, copy, imagery or code.

Principles taken from them:
1. One consistent card or row pattern for dishes.
2. A sticky call to action on mobile.
3. Scannable veg and spice tags.
4. One optional signature interaction.
5. A short scroll story with a progress cue.
6. The brand system first.
7. Illustration and photography can coexist.
8. Little friction in the cart.
9. Opening hours and status near the top.
10. Short, springy motion that respects reduced motion.

## Assets

All artwork is original inline SVG made for this project: the dish illustrations, the ingredient layers, the Mirchi mascot, the logo mark and the step icons. Nothing is hotlinked or reused from elsewhere. The fonts are Google Fonts, self-hosted by `next/font`.
