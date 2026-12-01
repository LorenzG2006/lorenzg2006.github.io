/* Vorhandene Werkzeuge zusätzlich in passenden Kapiteln anderer LVAs anzeigen. Nach allen tools-*.js laden. */
(function () {
  const LINKS = {
    'gds-wahrheitstafel': ['matha-2', 'adm-2'],
    'gds-aequivalenz': ['matha-2', 'adm-2'],
    'eima-quantoren': ['matha-3', 'adm-2'],
    'gds-aut-praedikatenlogik': ['matha-3'],
    'eima-mengen': ['matha-4', 'adm-3'],
    'eima-funktionen': ['matha-5', 'adm-3'],
    'eima-relationen': ['adm-3'],
    'eima-induktion': ['matha-9', 'adm-2'],
    'eima-primzahlen': ['adm-1'],
    'gds-stellenwert': ['adm-1'],
    'eima-schubfach': ['adm-4'],
    'gds-hamming': ['adm-9'],
    'gds-hammingabstand': ['adm-9'],
    'gds-ieee': ['ana-1'],
    'gds-fplabor': ['ana-1'],
  };
  for (const [id, secs] of Object.entries(LINKS)) {
    const t = BB.tools[id];
    if (!t) continue;
    t.sections = [...new Set([...(t.sections || []), ...secs])];
  }
})();
