// Key illustrations by canonical path so reordering the feed never changes a story's art.
const artwork: Record<string, { src: string; color: string } | undefined> = {
  '/2026/11/25/algorithm-competition-data-structure/': {
    src: '/illustrations/binary-tree.svg',
    color: '#3378bb',
  },
  '/2026/11/19/cpp-randomization/': { src: '/illustrations/random-pivot.svg', color: '#197b79' },
  '/2026/11/13/funny-running-in-dormitory/': {
    src: '/illustrations/running-route.svg',
    color: '#cf5239',
  },
  '/2026/11/10/simple-computer-lab/': { src: '/illustrations/processor.svg', color: '#4267b4' },
  '/2026/11/03/greedy-algorithm/': { src: '/illustrations/coins.svg', color: '#b4502c' },
  '/2026/11/02/cpp-sort-tutorial/': { src: '/illustrations/sorting.svg', color: '#296895' },
  '/2026/10/08/cpp-stl/': { src: '/illustrations/handbooks.svg', color: '#376f83' },
  '/2026/09/04/Cpp+fan+learns+Python/': { src: '/illustrations/languages.svg', color: '#3767a6' },
  '/2026/07/26/how-to-use-codex/': { src: '/illustrations/code-editor.svg', color: '#227460' },
  '/2023/11/05/printf用法详解/': { src: '/illustrations/print.svg', color: '#b34d36' },
  '/2023/11/04/OI要学什么？/': { src: '/illustrations/contest.svg', color: '#224d77' },
  '/2023/10/23/http/': { src: '/illustrations/response.svg', color: '#2965a1' },
};

export function getArticleArtwork(href: string) {
  return artwork[href];
}
