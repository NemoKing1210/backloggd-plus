// ==UserScript==
// @name               Backloggd Plus
// @name:ru            Backloggd Plus
// @name:zh-CN         Backloggd Plus
// @name:es            Backloggd Plus
// @name:pt-BR         Backloggd Plus
// @name:de            Backloggd Plus
// @name:fr            Backloggd Plus
// @name:ja            Backloggd Plus
// @name:ko            Backloggd Plus
// @name:pl            Backloggd Plus
// @namespace          https://github.com/NemoKing1210/backloggd-plus
// @version            0.10.1
// @author             NemoKing1210
// @description        Extends Backloggd and adds a Backloggd button on Steam game pages
// @description:ru     Расширяет Backloggd и добавляет кнопку Backloggd на страницах игр Steam
// @description:zh-CN  扩展 Backloggd：更多游戏信息、更丰富的界面与使用体验
// @description:es     Amplía Backloggd con más información de juegos, UI enriquecida y mejoras QoL
// @description:pt-BR  Amplia o Backloggd com mais info de jogos, UI enriquecida e melhorias QoL
// @description:de     Erweitert Backloggd um mehr Spielinfos, reichere UI und QoL-Features
// @description:fr     Enrichit Backloggd avec plus d’infos jeux, une UI améliorée et des QoL
// @description:ja     Backloggdを拡張：追加のゲーム情報、UI強化、QoL機能
// @description:ko     Backloggd 확장: 추가 게임 정보, 풍부한 UI, QoL 기능
// @description:pl     Rozszerza Backloggd o więcej informacji, bogatsze UI i usprawnienia QoL
// @license            MIT
// @icon               https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/site/src/assets/favicon.svg
// @homepage           https://github.com/NemoKing1210/backloggd-plus
// @homepageURL        https://github.com/NemoKing1210/backloggd-plus
// @source             https://github.com/NemoKing1210/backloggd-plus.git
// @supportURL         https://github.com/NemoKing1210/backloggd-plus/issues
// @downloadURL        https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js
// @updateURL          https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js
// @match              https://www.backloggd.com/*
// @match              https://backloggd.com/*
// @match              https://store.steampowered.com/app/*
// @match              https://steamcommunity.com/app/*
// @match              https://steamdb.info/app/*
// @tag                backloggd
// @tag                games
// @connect            www.backloggd.com
// @connect            backloggd.com
// @connect            store.steampowered.com
// @connect            api.steampowered.com
// @connect            steamdb.info
// @connect            gamestatus.info
// @connect            howlongtobeat.com
// @connect            opencritic-api.p.rapidapi.com
// @connect            www.pcgamingwiki.com
// @connect            opencritic.com
// @connect            html.duckduckgo.com
// @connect            www.protondb.com
// @connect            protondb.com
// @connect            cdn.jsdelivr.net
// @connect            latest.currency-api.pages.dev
// @connect            translate.googleapis.com
// @grant              GM_addStyle
// @grant              GM_addValueChangeListener
// @grant              GM_getValue
// @grant              GM_registerMenuCommand
// @grant              GM_setValue
// @grant              GM_xmlhttpRequest
// @grant              unsafeWindow
// @run-at             document-idle
// @noframes
// ==/UserScript==