# 🌍 LÁ — Antes de ir, conheça quem está lá.

**LÁ** é uma plataforma criada para conectar pessoas a destinos e, principalmente, a quem vive neles.

A proposta é aproximar viajantes, estudantes e pessoas interessadas em morar ou trabalhar em outras cidades dos moradores locais, permitindo que tenham acesso a experiências reais, informações e orientações de quem conhece o lugar de verdade.

Mais do que descobrir destinos, o LÁ busca criar conexões humanas e tornar novas experiências mais acessíveis, seguras e próximas da realidade.

---

## 💡 Sobre o projeto

Quantas vezes alguém já quis conhecer uma cidade, viajar, estudar ou até morar em outro país, mas não sabia por onde começar?

O LÁ surgiu com o objetivo de diminuir essa distância entre a vontade de conhecer um lugar e a experiência de quem já está lá.

A plataforma pretende oferecer um ambiente onde usuários possam explorar destinos, encontrar moradores, compartilhar experiências e conversar com pessoas que possam ajudá-los em seus objetivos.

## ✨ Funcionalidades

O projeto está sendo desenvolvido e possui as seguintes funcionalidades planejadas:

- 🌎 **Exploração de destinos:** encontre cidades e conheça suas possibilidades.
- 👥 **Conexão com moradores:** descubra pessoas que vivem nos destinos de interesse.
- 🔎 **Busca inteligente:** encontre pessoas e lugares de acordo com seus objetivos.
- 💬 **Chat integrado:** converse com viajantes pelo mapa; as mensagens sincronizam quando o Supabase está configurado.
- 🗺️ **Mapa interativo:** visualize localizações e explore regiões.
- 🤖 **Assistente com IA:** obtenha informações e orientações personalizadas.
- 🌐 **Tradução automática:** facilite a comunicação entre pessoas que falam idiomas diferentes.
- 📸 **LÁ Creator:** espaço pensado para compartilhar experiências e conteúdos.
- 🔐 **Segurança e privacidade:** recursos para tornar as conexões mais seguras.

## 🛠️ Tecnologias utilizadas

O projeto utiliza tecnologias de desenvolvimento web e programação:

| Tecnologia | Aplicação |
|---|---|
| HTML5 | Estrutura das páginas |
| CSS3 | Estilização e responsividade |
| JavaScript | Interatividade e funcionalidades |
| Python | Desenvolvimento do backend |
| Flask | Comunicação e estrutura do servidor |
| Inteligência Artificial | Assistência inteligente (em desenvolvimento) |
| Supabase | Autenticação, perfis, localização consentida e mensagens |

## ☁️ Configurar o Supabase

1. Abra o SQL Editor do seu projeto Supabase e execute [`schema.sql`](./schema.sql).
2. Execute [`storage-policies.sql`](./storage-policies.sql) para criar o bucket público `avatars` e as políticas de leitura e upload.
3. Em [`supabase-config.js`](./supabase-config.js), preencha `anonKey` com a chave pública `sb_publishable_...` (ou com a chave `anon` legada). Nunca use ou publique a chave secreta `sb_secret_...` ou `service_role`.
4. Habilite o provedor de e-mail e senha em **Authentication → Providers → Email**. Se a confirmação de e-mail estiver habilitada, confirme o endereço antes de entrar; envie a foto depois de entrar.
5. Sirva o site por HTTP em `localhost` ou HTTPS; não abra `index.html` diretamente como `file://`.

Sem uma chave pública preenchida, o site mostra o modo local de demonstração e seus viajantes de exemplo. Com a chave preenchida, a interface identifica o modo nuvem e mostra falhas de configuração ou autenticação; não troca silenciosamente para o modo local.

O SQL habilita RLS: usuários autenticados leem o próprio perfil e perfis com compartilhamento ativo; a localização exata deixa de aparecer após dois minutos sem atualização. Pausar ou sair remove as coordenadas do perfil. Mensagens só podem ser lidas pelos participantes e enviadas pelo próprio usuário autenticado.

## 🎯 Objetivo

Construir uma plataforma que vá além de um guia de viagens tradicional, oferecendo uma experiência que une tecnologia, informação e conexão entre pessoas.

O objetivo é transformar o LÁ em um ambiente onde descobrir um lugar também significa conhecer quem faz parte dele.

## 🚧 Status do desenvolvimento

<escape>🔄</escape> **Em desenvolvimento — Projeto reconstruído do zero.**

O projeto está sendo desenvolvido gradualmente, com implementação e testes de suas funcionalidades.

Novas funcionalidades serão adicionadas conforme o desenvolvimento avançar.

## 📂 Estrutura do projeto

A estrutura será organizada para separar os arquivos de interface, estilos, funcionalidades e backend.

```text
projeto-la/
│
├── index.html
├── style.css
├── script.js
├── supabase-config.js
├── schema.sql
│
├── app.py
│
├── assets/
│   ├── images/
│   └── icons/
│
└── README.md
```

*Estrutura ilustrativa, sujeita a alterações durante o desenvolvimento.*

## 🚀 Nossa visão

Acreditamos que conhecer um lugar é muito mais do que visitar pontos turísticos.

É entender sua cultura, descobrir suas possibilidades, ouvir histórias e conhecer pessoas.

**Porque antes de ir, é importante conhecer quem está LÁ.**

---

Desenvolvido com dedicação, criatividade e tecnologia. ❤️

