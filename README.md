# fumiga-plagas-web

Portal web del **administrador** de Fumiga Plagas (React + Vite + TypeScript). Hexagonal por dominio: `src/<dominio>/{domain,application,adapter/in,adapter/out}`.

- Habla con el backend SOLO por el gateway (`/api` → `http://localhost:8080`, proxy de Vite). No conoce los puertos de cada microservicio.
- Contratos: [`fumiga-plagas-contracts`](https://github.com/Kevin-Stiven-Lopez-Amaya404/fumiga-plagas-contracts).

## Arrancar
```bash
# antes: fumiga-plagas-infra (Postgres + migraciones + gateway) y los 3 servicios
npm install
npm run dev     # http://localhost:5173
```

## Pruebas
`npm test` (Vitest + Testing Library) · `npm run build`. La CI las corre en cada PR.
