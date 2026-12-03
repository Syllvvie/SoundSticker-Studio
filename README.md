# SoundSticker Studio

![Version](https://img.shields.io/badge/version-1.2.1-blue) ![Node.js](https://img.shields.io/badge/Node.js-22%2B-green) ![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)

Crie figurinhas animadas com áudio para o WhatsApp, diretamente de uma interface web local. Escolha um vídeo ou áudio, recorte o trecho desejado, confira a prévia e envie a figurinha para sua própria conversa.

## Funcionalidades

- Editor de corte de 1 a 30 segundos.
- WebP animado a partir de vídeo ou imagem personalizada estática com áudio.
- Prévia sincronizada com controles de reprodução.
- Áudio Ogg/Opus mono, 48 kHz, com opções de 32, 48 e 64 kbps.
- Animação de 512 × 512 pixels, até 15 FPS na v1.2.1, com redução automática para caber no limite de 950.000 bytes.
- Conexão por QR Code e envio para a própria conta.
- Servidor local em `127.0.0.1:3030`.

## Instalação

Requisitos: [Node.js 22+](https://nodejs.org/), [Git](https://git-scm.com/) e [FFmpeg](https://ffmpeg.org/download.html) com `ffmpeg` e `ffprobe` disponíveis no PATH. Use Chrome ou Edge atualizado para a prévia sincronizada.

No Windows, extraia o ZIP ou clone o repositório e execute `INICIAR.bat`. A primeira instalação requer internet.

Alternativamente, no terminal, dentro da pasta do projeto:

```sh
npm install
npm start
```

Abra <http://127.0.0.1:3030>.

## Como usar

1. Conecte o WhatsApp pelo QR Code, em Aparelhos conectados.
2. Selecione um vídeo com áudio ou um áudio e uma imagem personalizada.
3. Ajuste o início e o fim do trecho, a taxa de áudio e o enquadramento.
4. Prepare a figurinha e confira a prévia.
5. Confirme o envio para sua própria conversa e encaminhe pelo WhatsApp, se desejar.

## Estrutura

```text
public/index.html       Interface e editor
server.mjs              Servidor Express, conexão e envio
animation.mjs           Conversão de vídeo para WebP
vendor/wa-sound-sticker Biblioteca incorporada e adaptada
INICIAR.bat             Inicialização no Windows
```

## Limitações e privacidade

- Integração não oficial; mudanças no WhatsApp podem interromper o funcionamento. A prévia local não garante reprodução no destinatário.
- Vídeos complexos podem exigir redução da qualidade, dos FPS ou da duração. A conversão pode demorar.
- A sessão fica em `auth/`. Nunca publique essa pasta, QR Codes, logs ou chaves de mídia. Para revogar a sessão, use Aparelhos conectados no celular.
- Arquivos enviados para preparação são processados localmente; o envio utiliza os serviços do WhatsApp. A mídia preparada permanece em memória até nova preparação ou encerramento.
- Limite de upload: 200 MiB por arquivo. Use somente mídia que você tem autorização para compartilhar.
- Não exponha o servidor à internet. Não há autenticação multiusuário.

## Créditos e licenciamento

O projeto utiliza [Baileys](https://github.com/WhiskeySockets/Baileys), [wa-sound-sticker](https://github.com/alkhrzmy/wa-sound-sticker), Express, Multer, QRCode, Sharp e FFmpeg. A cópia adaptada de wa-sound-sticker preserva a [licença MIT original](vendor/wa-sound-sticker/LICENSE) e os créditos de Gymnastiar Al K (@alkhrzmy).

A licença do código próprio do Studio ainda deve ser definida pelo responsável pelo repositório. As dependências mantêm suas respectivas licenças. Consulte [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Projeto independente, sem afiliação com WhatsApp ou Meta.
