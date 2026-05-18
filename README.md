# AuraFit PWA

App fitness instalavel no iPhone pelo Safari. Esta versao roda como PWA, entao nao precisa de Expo Go, Xcode ou Mac.

## O que tem nesta versao

- Dashboard AuraFit com readiness score.
- Recovery por grupo muscular.
- Treino recomendado com logica local.
- Registro rapido por frase, por exemplo: `Cadeira extensora, 30 quilos, 12 reps`.
- Aba Coach com IA opcional usando chave Anthropic salva apenas no aparelho.

## Rodar no computador

Instale o Node.js LTS e rode:

```bash
npm install
npm run dev
```

Depois abra o link que aparecer no terminal.

## Publicar na Vercel

1. Extraia a pasta `forma-app`.
2. Crie um repositorio no GitHub.
3. Suba os arquivos da pasta.
4. Em vercel.com, clique em New Project.
5. Importe o repositorio do GitHub.
6. Clique em Deploy.

A Vercel detecta Vite automaticamente.

## Instalar no iPhone

1. Abra o link da Vercel no Safari.
2. Toque em Compartilhar.
3. Toque em Adicionar a Tela de Inicio.
4. Confirme o nome AuraFit.

## Observacao sobre API

A chave Anthropic no navegador e aceitavel para teste pessoal, mas nao e o ideal para um app publico. Para publicar para outras pessoas, mova a chamada de IA para uma API serverless na Vercel.
