/* Feste Quizfragen Orientierung (180.766). Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## ori-1
? Worauf zielt ein Universitätsstudium vor allem?
- auf das Bedienen aktueller Werkzeuge
+ auf Know-why: verstehen, wie und warum Lösungen funktionieren und was daraus folgt
- auf einen möglichst schnellen Abschluss
- ausschließlich auf handwerkliche Fertigkeiten
> Werkzeugwissen veraltet schnell, Grundlagenwissen bleibt. Darauf baut das Know-how auf.
? Welche Aussage über Know-how und Know-why stimmt?
- Know-why ist nur trockene Theorie ohne Nutzen.
- Know-how erklärt die Folgen einer Lösung.
+ Know-how fragt nach dem Wie, Know-why nach dem Warum und den Folgen.
- Beide bedeuten dasselbe.
> Know-why macht verständlich, warum etwas funktioniert und wann nicht.
? Welche Beschreibung passt am besten zur Informatik?
- die Wissenschaft vom Computer als Gerät
+ die Wissenschaft von Darstellung, Speicherung, Verarbeitung und Übertragung von Information
- eine Teildisziplin der Elektrotechnik ohne eigene Theorie
- Programmieren auf hohem Niveau
> Computer sind ein Werkzeug. Algorithmen und Information sind die eigentlichen Gegenstände.
? Was meint „Wissensgesellschaft“ im Zusammenhang mit Informatik?
- eine Gesellschaft ohne Computer
- eine Gesellschaft, in der nur Fachleute Wissen haben
+ Wissen und Information sind zentrale Ressourcen, und dafür braucht es Informatik-Expertise
- ein Verein von Informatikerinnen und Informatikern
> Daraus folgt auch die Verantwortung der Informatik für die Folgen ihrer Systeme.

## ori-2
? Wodurch sind österreichische Universitäten grundlegend geregelt?
- durch Beschlüsse aller Professorinnen und Professoren
- direkt durch Weisungen des Ministeriums
+ durch ein Gesetz, das Universitätsgesetz
- durch die Studierendenvertretung
> Innerhalb des Gesetzes regeln Universitäten ihre Organisation autonom.
? Welches Organ ist das Aufsichtsorgan einer Universität?
+ Universitätsrat
- Senat
- Rektorat
- Studiendekanat
> Das Rektorat leitet, der Senat vertritt die Universitätsangehörigen, der Universitätsrat beaufsichtigt.
? Welches Organ gestaltet die Curricula inhaltlich?
- Rektorat
- Universitätsrat
+ Senat
- Bundesministerium
> Der Senat erlässt die Studienpläne.
? Wie ist das Verhältnis zwischen Bund und Universität geregelt?
- Universitäten müssen sich vollständig selbst finanzieren.
+ Der Bund finanziert und schließt Leistungsvereinbarungen ab.
- Universitäten sind unselbständige Dienststellen des Bundes.
- Der Bund legt jede Lehrveranstaltung fest.
> Universitäten sind vollrechtsfähig, die Finanzierung läuft über Leistungsvereinbarungen.
? Zu welchem Forschungsschwerpunkt der Fakultät passt Computer Vision?
- Logic and Computation
- Computer Engineering
+ Visual Computing and Human-Centered Technology
- Information Systems Engineering
> Bildverarbeitung, Graphik, VR/AR und nutzerzentrierte Forschung gehören dorthin.

## ori-3
? Welchen Abschluss verleiht die TU Wien nach einem Masterstudium?
- BSc
+ Dipl.-Ing.
- Dr.techn.
- Mag.
> Bachelor: BSc, Master: Dipl.-Ing., Doktorat: Dr.techn.
? Wofür steht STEOP?
+ Studieneingangs- und Orientierungsphase
- Studien-Erfolgs-Optimierungsprogramm
- Standardisierte Eingangsprüfung
- Studienende-Orientierungsphase
> Sie dient dazu, die Studienwahl zu überprüfen.
? Was misst ein ECTS-Punkt?
- die Anzahl der Vorlesungsstunden
+ den durchschnittlichen Arbeitsaufwand, 25 Stunden
- die Note einer Prüfung
- 30 Stunden Präsenzzeit
> Gezählt wird der gesamte Aufwand inklusive Selbststudium, nicht nur Präsenz.
? Wie viele Stunden Aufwand bedeutet eine LVA mit $4$ ECTS?
- $40$
- $60$
+ $100$
- $120$
> $4 \cdot 25 = 100$ Stunden.
? Wie viele Bachelorstudien hat die Fakultät für Informatik derzeit laut Orientierung?
- eines
+ drei
- sieben
- zwölf
> Informatik (mit Vertiefungen), Wirtschaftsinformatik und Technische Informatik.

## ori-4
? Welche Motivation ist intrinsisch?
- ein hohes Gehalt
- der Wunsch der Eltern
+ Neugier auf das Fach
- eine gute Note für ein Stipendium
> Intrinsisch kommt aus der Sache selbst, extrinsisch von außen.
? Welche Lernstrategie wirkt am besten?
- den Stoff mehrmals durchlesen und markieren
+ sich selbst abfragen und den Stoff anderen erklären
- die Nacht vor der Prüfung durchlernen
- warten, bis man motiviert ist
> Aktives Abrufen zeigt, was fehlt, und festigt das Gelernte.
? Was ist Prokrastination?
- eine Folge von Faulheit oder geringer Intelligenz
+ unnötiges Aufschieben, obwohl man die negativen Folgen kennt
- eine besonders effiziente Lernmethode
- jede Pause beim Lernen
> Ursachen sind etwa unklare Ziele oder Perfektionismus, nicht Faulheit.
? Nach dem Eisenhower-Prinzip: Was tut man mit wichtigen, nicht dringenden Aufgaben?
- sofort erledigen
- delegieren
+ einplanen und einen Termin festlegen
- weglassen
> Genau diese Aufgaben, etwa Prüfungsvorbereitung, bleiben sonst liegen, bis sie dringend sind.
? Welche Pausenregel passt zu den Empfehlungen?
- mehrere Stunden ohne Unterbrechung lernen
+ nach etwa 90 bis 120 Minuten rund 15 Minuten Pause, mit etwas anderem als Lernen
- in der Pause am Handy weiterlesen
- Bewegungspausen vermeiden
> Die Pause soll sich vom Lernen unterscheiden, Bewegung hilft.

## ori-5
? Was unterscheidet ein indirektes von einem direkten Zitat?
- Ein indirektes Zitat braucht keine Quelle.
+ Es gibt den Gedanken sinngemäß in eigenen Worten wieder, braucht aber trotzdem eine Quelle.
- Es steht in Anführungszeichen.
- Es ist nur in Fußnoten erlaubt.
> Auch sinngemäß übernommene Gedanken muss man kennzeichnen.
? Ist eine übersetzte, nicht gekennzeichnete Passage aus einem englischen Paper ein Plagiat?
+ ja
- nein, weil sie übersetzt wurde
- nur wenn sie länger als eine Seite ist
- nur bei Abschlussarbeiten
> Plagiat ist das Ausgeben fremder Arbeit als eigene, egal in welcher Sprache.
? Welche Quelle ist für eine wissenschaftliche Arbeit am verlässlichsten?
- ein anonymer Forenbeitrag
- eine Werbebroschüre eines Herstellers
+ ein begutachteter Artikel in einer Fachzeitschrift oder Konferenz
- eine Zusammenfassung ohne Quellenangaben
> Peer Review, genannte Autoren und Belege sprechen für Verlässlichkeit.
? Was gehört nicht zur guten wissenschaftlichen Praxis?
- Methoden nachvollziehbar beschreiben
- fremde Ideen kennzeichnen
+ nur die Messungen berichten, die die eigene These stützen
- Hilfsmittel offenlegen
> Selektives Berichten verfälscht das Ergebnis.

## ori-6
? Was ist in Österreich verfassungsrechtlich geschützt?
+ die Freiheit der Wissenschaft und ihrer Lehre
- die Pflicht zur Forschung an jeder Universität
- das Recht auf einen Studienplatz in jedem Fach
- die Anwesenheitspflicht in Vorlesungen
> Staatsgrundgesetz Art. 17: „Die Wissenschaft und ihre Lehre ist frei.“
? Welcher Grundsatz findet sich typischerweise in Ethik-Kodizes der Informatik?
- Hauptsache, das System ist schnell.
+ Schaden vermeiden und die Privatsphäre achten
- Grenzen des eigenen Systems verschweigen
- nur Anforderungen der Auftraggeber zählen
> Dazu kommen Ehrlichkeit, Fairness und fachliche Kompetenz.
? Warum ist Diversität in Entwicklungsteams auch fachlich sinnvoll?
- Sie ist nur eine Formalität.
+ Unterschiedliche Perspektiven helfen, Systeme zu bauen, die für mehr Menschen funktionieren.
- Sie macht Projekte immer billiger.
- Sie ersetzt das Testen.
> Wer nur an Nutzer wie sich selbst denkt, übersieht andere Bedürfnisse.
? Was folgt aus der Freiheit der Forschung?
- Forschende müssen keine Regeln beachten.
+ Freiheit verlangt gute wissenschaftliche Praxis und Nachdenken über Folgen.
- Ergebnisse müssen nicht veröffentlicht werden.
- Ethik ist Privatsache.
> Freiheit heißt nicht Beliebigkeit, etwa bei Dual-Use-Forschung.

## ori-7
? Welche drei Berufsprofile berücksichtigen die Studien der Fakultät laut Orientierung?
+ Master Practitioner, Researcher, Innovator
- Programmer, Tester, Manager
- Lehrende, Beratung, Vertrieb
- Junior, Senior, Lead
> Praxis, Forschung und Innovation bzw. Gründung.
? Welche Zusatzangebote bietet die Fakultät studienübergreifend an?
- Auslandssemester-Pflicht und Fernstudium
+ Bachelor with Honors und Zusatzcurriculum Innovation
- Doppelabschluss mit einer Partneruni
- nur Sommerkurse
> Beide richten sich an Studierende aller Bachelorstudien der Fakultät.
? Warum ist Know-why für die Karriere in der Informatik besonders wichtig?
- weil Werkzeuge sich nie ändern
+ weil Werkzeuge schnell veralten und Grundlagen den Umstieg auf Neues ermöglichen
- weil Arbeitgeber nur Theorie verlangen
- weil Praxis im Beruf keine Rolle spielt
> Lebenslanges Lernen gehört zum Beruf, Grundlagen machen es leichter.
? Was sollte man vor der Wahl der Bachelor-Vertiefung prüfen?
- nur, welche Vertiefung die meisten Studierenden wählen
+ welche Master die Vertiefung ohne Auflagen zulassen und welche Berufsfelder dazu passen
- nur die Anzahl der Prüfungen
- gar nichts, die Vertiefung ist später beliebig änderbar
> Die Zulassungsbedingungen stehen im Curriculum des jeweiligen Masters.
`;

  let sec = null, cur = null;
  const flush = () => { if (cur && sec) BB.addQuiz(sec, [cur]); cur = null; };
  for (const raw of RAW.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const tag = line[0], rest = line.slice(2);
    if (line.startsWith('## ')) { flush(); sec = line.slice(3).trim(); }
    else if (tag === '?') { flush(); cur = { q: rest, a: [], c: -1, why: '' }; }
    else if (tag === '+' && cur) { cur.c = cur.a.length; cur.a.push(rest); }
    else if (tag === '-' && cur) cur.a.push(rest);
    else if (tag === '>' && cur) cur.why += (cur.why ? '\n' : '') + rest;
  }
  flush();
})();
