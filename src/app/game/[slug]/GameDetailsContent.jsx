"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Heart, Share2, Check, ArrowLeft, Camera, MonitorPlay, Gamepad2, Play, FolderOpen } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import PlatformBadge from "@/components/platform-badge/PlatformBadge";
import YouTubePlayer from "@/components/youtube-player/YouTubePlayer";
import GlossaryTooltip from "@/components/glossary-tooltip/GlossaryTooltip";
import EmulatorPlayer from "@/components/EmulatorPlayer";
import AchievementsPanel from "@/components/achievements/AchievementsPanel";
import { useFavorites } from "@/hooks/useFavorites";
import { usePlayHistory } from "@/hooks/usePlayHistory";
import { useAuth } from "@/hooks/useAuth";
import { EJS_SYSTEMS } from "@/lib/constants";
import { getSavedFolder, findRomInFolder, pickRomFolder, isSupported as isFsSupported } from "@/lib/rom-folder";

export default function GameDetailsContent({ game, glossary = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { isFavorite, addFavorite, removeFavorite } = useFavorites(user?.id);
  const { record } = usePlayHistory(user?.id);
  const favorite = isFavorite(game.id);

  const [showPlayer, setShowPlayer] = useState(false);
  const [romFile, setRomFile] = useState(null);
  const [folderSaved, setFolderSaved] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const systemSupported = Boolean(EJS_SYSTEMS[game.platforms?.short_name]);

  // Verifica se já tem pasta salva ao montar
  useEffect(() => {
    if (isFsSupported()) {
      getSavedFolder().then((h) => setFolderSaved(!!h));
    }
  }, []);

  const handlePlayClick = async () => {
    // Tenta encontrar a ROM na pasta salva
    if (isFsSupported()) {
      const dir = await getSavedFolder();
      if (dir) {
        const file = await findRomInFolder(dir, game);
        if (file) {
          setRomFile(file);
          setShowPlayer(true);
          if (user) record.mutate(game.id);
          return;
        }
      }
    }

    // Fallback: seletor de arquivo
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".zip,.sfc,.smc,.nes,.gb,.gbc,.gba,.n64,.z64,.v64,.nds,.gen,.md,.sms,.gg,.iso,.cso,.pbp,.bin,.cue,.a26,.rom";
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        setRomFile(file);
        setShowPlayer(true);
        if (user) record.mutate(game.id);
      }
    };
    input.click();
  };

  const handleSaveFolder = async () => {
    const handle = await pickRomFolder();
    if (handle) setFolderSaved(true);
  };

  const toggleFavorite = () => {
    if (!user) {
      // Sem login, leva para a tela de entrada e volta para este jogo depois
      router.push(`/auth?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (favorite) {
      removeFavorite.mutate(game.id);
    } else {
      addFavorite.mutate(game.id);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `${game.title} — GamePlex`,
      text: `Olha esse jogo no GamePlex: ${game.title}`,
      url: window.location.href,
    };
    // Celular: menu nativo de compartilhar (WhatsApp, etc.)
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // Usuário cancelou o compartilhamento; nada a fazer
      }
      return;
    }
    // Computador: copia o link e mostra confirmação no botão
    try {
      await navigator.clipboard.writeText(shareData.url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Clipboard indisponível (contexto inseguro); ignora
    }
  };

  const renderDescription = (text) => {
    if (!text || !glossary.length) return text;

    let parts = [text];

    glossary.forEach((item) => {
      const newParts = [];
      const regex = new RegExp(`\\b(${item.term})\\b`, "gi");

      parts.forEach((part) => {
        if (typeof part !== "string") {
          newParts.push(part);
          return;
        }

        const split = part.split(regex);
        split.forEach((subPart, i) => {
          if (subPart.toLowerCase() === item.term.toLowerCase()) {
            newParts.push(
              <GlossaryTooltip
                key={`${item.term}-${i}`}
                term={subPart}
                definition={item.definition}
              />
            );
          } else if (subPart) {
            newParts.push(subPart);
          }
        });
      });
      parts = newParts;
    });

    return parts;
  };

  const video = game.game_videos?.[0];
  const screenshots = game.game_screenshots || [];
  // ra_game_id é o campo opcional na tabela games que mapeia ao RetroAchievements
  const raGameId = game.ra_game_id || null;

  return (
    <main className="min-h-screen bg-zinc-950 text-white pb-20">
      {/* Hero Section */}
      <div className="relative h-[70vh] w-full">
        <Image
          src={game.cover_url}
          alt={game.title}
          fill
          sizes="100vw"
          className="object-cover opacity-40 blur-sm"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-transparent" />

        <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-12 md:px-16">
          <Link
            href="/"
            className="mb-6 flex items-center gap-2 text-zinc-400 hover:text-white transition w-fit"
          >
            <ArrowLeft size={20} />
            <span>Voltar</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-end gap-8">
            <div className="relative h-72 w-48 shrink-0 overflow-hidden rounded-lg shadow-2xl border border-zinc-800">
              <Image
                src={game.cover_url}
                alt={game.title}
                fill
                sizes="192px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-col">
              <div className="mb-2 flex items-center gap-3">
                <PlatformBadge platform={game.platforms} />
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                  {game.developer}
                </span>
              </div>
              <h1 className="mb-4 text-4xl font-bold md:text-7xl uppercase tracking-tighter italic">
                {game.title}
              </h1>

              <div className="flex items-center gap-4 mb-8">
                <span className="text-green-500 font-bold text-lg">{game.year}</span>
                <span className="border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400 uppercase tracking-widest font-black">
                  Original
                </span>
                <div className="h-1 w-1 rounded-full bg-zinc-700" />
                <span className="text-zinc-300 font-medium">
                  {game.genre?.join(", ")}
                </span>
              </div>

              <div className="flex flex-wrap gap-4">
                {/* Botão Jogar — sempre visível se sistema suportado, sem obrigação de login */}
                {systemSupported && (
                  <button
                    onClick={handlePlayClick}
                    className="flex items-center gap-2 rounded bg-white px-8 py-4 font-bold text-black transition hover:bg-zinc-200"
                  >
                    <Play size={20} fill="currentColor" />
                    Jogar
                  </button>
                )}

                <button
                  onClick={toggleFavorite}
                  className={`flex items-center gap-2 rounded px-8 py-4 font-bold transition border ${
                    favorite
                      ? "bg-red-600 border-red-600 text-white"
                      : "bg-zinc-800/80 backdrop-blur-sm border-zinc-700 hover:bg-zinc-700 text-white"
                  }`}
                >
                  <Heart size={20} fill={favorite ? "currentColor" : "none"} />
                  {favorite ? "Na Minha Lista" : "Minha Lista"}
                </button>

                <button
                  onClick={handleShare}
                  title={linkCopied ? "Link copiado!" : "Compartilhar"}
                  aria-label="Compartilhar"
                  className={`flex items-center justify-center rounded-full backdrop-blur-sm p-4 transition border ${
                    linkCopied
                      ? "bg-green-900/30 border-green-700 text-green-400"
                      : "bg-zinc-800/80 border-zinc-700 hover:bg-zinc-700"
                  }`}
                >
                  {linkCopied ? <Check size={20} /> : <Share2 size={20} />}
                </button>

                {isFsSupported() && systemSupported && (
                  <button
                    onClick={handleSaveFolder}
                    title={folderSaved ? "Pasta de ROMs salva" : "Salvar pasta de ROMs"}
                    className={`flex items-center gap-2 rounded px-4 py-4 text-sm font-medium transition border ${
                      folderSaved
                        ? "bg-green-900/30 border-green-700 text-green-400"
                        : "bg-zinc-800/80 border-zinc-700 text-zinc-400 hover:text-white hover:border-zinc-500"
                    }`}
                  >
                    <FolderOpen size={18} />
                    {folderSaved ? "Pasta Salva" : "Salvar Pasta"}
                  </button>
                )}
              </div>

              {/* Aviso de sistema não suportado no browser */}
              {!systemSupported && (
                <p className="mt-4 text-xs text-zinc-600 italic">
                  Emulação em navegador não disponível para{" "}
                  {game.platforms?.short_name || "esta plataforma"} ainda.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="px-6 py-12 md:px-16 grid grid-cols-1 lg:grid-cols-12 gap-16">
        <div className="lg:col-span-8 space-y-16">
          <section>
            <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-600 mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-zinc-800" />
              Sobre o Jogo
            </h2>
            <div className="text-zinc-400 text-xl leading-relaxed max-w-3xl">
              {renderDescription(game.description)}
            </div>
          </section>

          {video && (
            <section>
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-600 mb-6 flex items-center gap-3">
                <MonitorPlay size={18} className="text-zinc-700" />
                Trailer & Gameplay
              </h2>
              <YouTubePlayer videoId={video.youtube_id} title={video.title} />
            </section>
          )}

          {screenshots.length > 0 && (
            <section>
              <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-600 mb-6 flex items-center gap-3">
                <Camera size={18} className="text-zinc-700" />
                Galeria de Capturas
              </h2>
              <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide snap-x">
                {screenshots.map((screen, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-video h-48 shrink-0 overflow-hidden rounded-xl border border-zinc-800 snap-start group"
                  >
                    <Image
                      src={screen.url}
                      alt={`${game.title} screenshot ${idx + 1}`}
                      fill
                      sizes="384px"
                      className="object-cover transition duration-500 group-hover:scale-110"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Conquistas do RetroAchievements */}
          <AchievementsPanel raGameId={raGameId} gameTitle={game.title} />
        </div>

        <div className="lg:col-span-4 space-y-12">
          <section>
            <h2 className="text-sm font-black uppercase tracking-[0.3em] text-zinc-600 mb-8">
              Especificações
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {game.technical_specs &&
                Object.entries(game.technical_specs)
                  .filter(([, v]) => typeof v !== "boolean")
                  .slice(0, 8)
                  .map(([key, value]) => (
                    <div
                      key={key}
                      className="bg-zinc-900/30 p-3 rounded-lg border border-zinc-800/50"
                    >
                      <span className="block text-[9px] uppercase text-zinc-600 font-bold tracking-wider mb-1">
                        {key.replace(/_/g, " ")}
                      </span>
                      <span className="text-zinc-300 font-medium text-sm">
                        {String(value)}
                      </span>
                    </div>
                  ))}
            </div>
          </section>

          <section className="space-y-6 pt-8 border-t border-zinc-900">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">
                Desenvolvedor
              </span>
              <span className="text-zinc-300 font-bold">{game.developer}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">
                Distribuidora
              </span>
              <span className="text-zinc-300 font-bold">{game.publisher}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">
                Lançamento
              </span>
              <span className="text-zinc-300 font-bold">{game.year}</span>
            </div>
          </section>

          {/* Plataforma no RetroAchievements */}
          {raGameId && (
            <section className="pt-6 border-t border-zinc-900">
              <a
                href={`https://retroachievements.org/game/${raGameId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs text-zinc-600 hover:text-yellow-500 transition group"
              >
                <span className="text-lg">🏆</span>
                <span>Ver página no RetroAchievements</span>
              </a>
            </section>
          )}
        </div>
      </div>

      {/* Player do EmulatorJS — recebe o arquivo local direto */}
      {showPlayer && (
        <EmulatorPlayer
          game={game}
          localFile={romFile}
          onClose={() => {
            setShowPlayer(false);
            setRomFile(null);
          }}
        />
      )}
    </main>
  );
}
