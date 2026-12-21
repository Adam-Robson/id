# LE FOG

[![Build & Tests](https://img.shields.io/github/actions/workflow/status/Adam-Robson/id/node.js.yml?branch=main&label=build%20%26%20tests&logo=githubactions&logoColor=white)](https://github.com/Adam-Robson/id/actions/workflows/node.js.yml)
[![Deployed on Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com)
[![Node](https://img.shields.io/badge/node-26-5FA04E?logo=nodedotjs&logoColor=white)](.nvmrc)
[![Next.js](https://img.shields.io/github/package-json/dependency-version/Adam-Robson/id/next?label=next.js&logo=nextdotjs&logoColor=white&color=000000)](https://nextjs.org)
[![React](https://img.shields.io/github/package-json/dependency-version/Adam-Robson/id/react?label=react&logo=react&logoColor=black&color=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/github/package-json/dependency-version/Adam-Robson/id/dev/typescript?label=typescript&logo=typescript&logoColor=white&color=3178C6)](https://www.typescriptlang.org)
[![Tested with Vitest](https://img.shields.io/badge/tested%20with-Vitest-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev)
[![Linted with Biome](https://img.shields.io/badge/linted%20with-Biome-60A5FA?logo=biome&logoColor=white)](https://biomejs.dev)
[![Last commit](https://img.shields.io/github/last-commit/Adam-Robson/id)](https://github.com/Adam-Robson/id/commits/main)

The source for [lefog.xyz](https://lefog.xyz), the home of LE FOG.

## The band

LE FOG is the band of Adam Robson: a home recording project based in
Portland, Oregon, making music since 2020. Every song is written,
performed, recorded, produced and released independently.

## The site

- **Discography.** Every album has its own page with its cover,
  tracklist and release year, newest release first.
- **Listening.** Anyone can browse the catalog. A free account unlocks
  streaming and downloads of every song.
- **Player.** One player follows you around the site. It moves on to the
  next track by itself and announces each one to screen readers.
- **Contact.** A form for getting in touch with the band.
- **Light and dark themes**, following your system setting or your
  choice.

## Built with

| Piece                                                 | Used for                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| [Next.js](https://nextjs.org) (App Router) and React  | Pages, routing and the API routes behind streaming and contact |
| [TypeScript](https://www.typescriptlang.org)          | All of the code                                                |
| [Cloudflare R2](https://developers.cloudflare.com/r2) | Storing the audio files and contact messages                   |
| [Clerk](https://clerk.com)                            | Accounts and sign-in                                           |
| [Vercel](https://vercel.com)                          | Hosting, deploys from `main`, and analytics                    |
| [Tailwind CSS](https://tailwindcss.com)               | Styling, alongside plain CSS                                   |
| [Phosphor Icons](https://phosphoricons.com)           | Icons                                                          |
| [Vitest](https://vitest.dev)                          | Tests                                                          |
| [Biome](https://biomejs.dev)                          | Linting and formatting                                         |
| GitHub Actions                                        | Typecheck, lint, build and tests on every pull request         |

The songs live in R2 and the site lists whatever is there, so a new
record goes up by uploading its tracks and adding an entry for it in
`src/lib/constants/album-meta.ts`. Audio is never public: the site hands
signed-in listeners short-lived signed links to each file.
