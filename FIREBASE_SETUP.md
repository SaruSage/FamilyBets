# Configuração do Firebase — Maison Noir

Siga os passos abaixo para ativar a sincronização em tempo real entre celulares e computadores usando o plano gratuito (Spark) do Firebase:

## 1. Criar Projeto e App Web
1. Acesse [Firebase Console](https://console.firebase.google.com/) e crie um projeto.
2. No painel do projeto, clique no ícone **Web (`</>`)** para registrar um app e copie o objeto `firebaseConfig`.
3. Abra o arquivo `js/firebase-config.js` e substitua os campos de `window.FIREBASE_CONFIG` pelos seus dados reais.

## 2. Ativar Autenticação (E-mail/Senha)
1. No menu lateral do Firebase Console, acesse **Build → Authentication**.
2. Clique em **Get started** (Começar) e ative o provedor **E-mail/senha** (*Email/Password*).
   - O aplicativo cria automaticamente um identificador interno seguro a partir do **Primeiro Nome + Dia de Aniversário** e autentica com a **senha de 6 dígitos** informada pelo usuário.

## 3. Ativar Cloud Firestore e Aplicar as Regras
1. No menu lateral, acesse **Build → Firestore Database** e clique em **Create database** (modo de produção).
2. Abra a aba **Rules** (Regras) no Firestore.
3. Copie todo o conteúdo do arquivo [`firestore.rules`](./firestore.rules) e clique em **Publish** (Publicar).

## 4. Como hospedar / abrir no celular
Como o aplicativo não precisa de etapa de build (`npm`/`node`), você pode publicar os arquivos diretamente em:
- **Firebase Hosting**, **GitHub Pages**, **Netlify** ou **Vercel** (arrastando a pasta do projeto), ou
- Abrir `index.html` diretamente no navegador para testar localmente (o modo demonstração local inclusive sincroniza múltiplas abas no mesmo computador!).
