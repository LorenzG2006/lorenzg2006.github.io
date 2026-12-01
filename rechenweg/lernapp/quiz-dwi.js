/* Feste Quizfragen DWI (187.B12). Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## dwi-1
? Welche drei Traditionen werden in der Informatik häufig unterschieden?
+ formal-mathematisch, ingenieurwissenschaftlich, empirisch
- Hardware, Software, Netzwerke
- Theorie, Praxis, Didaktik
- imperativ, funktional, objektorientiert
> Jede Tradition hat eigene Fragen, Methoden und Gütekriterien. Die letzte Option sind Programmierparadigmen.
? Wann gilt ein Ergebnis in der ingenieurwissenschaftlichen Tradition als gut?
- wenn es lückenlos bewiesen ist
+ wenn das System seine Anforderungen unter den Randbedingungen erfüllt
- wenn es in einer Fachzeitschrift steht
- wenn möglichst viele Messungen vorliegen
> Beweis ist das Kriterium der formalen, Messung das der empirischen Tradition.
? Was unterscheidet die Informatik deutlich von den klassischen Naturwissenschaften?
- Sie verwendet keine Mathematik.
- Sie macht keine Experimente.
+ Ihr Gegenstand sind großteils von Menschen gemachte Artefakte.
- Sie hat keine Theorien.
> Programme und Systeme werden gebaut, nicht vorgefunden. Experimente und Mathematik kommen trotzdem vor.
? Ein Sortierverfahren wird auf echten Daten gemessen. Welche Tradition ist das?
- formal-mathematisch
- ingenieurwissenschaftlich
+ empirisch
- keine
> Messen an der Wirklichkeit ist empirisch. Ein Laufzeitbeweis wäre formal.

## dwi-2
? Welche Schlussweise ist wahrheitserhaltend?
+ Deduktion
- philosophische Induktion
- Abduktion
- Analogieschluss
> Aus wahren Prämissen folgt bei der Deduktion zwingend eine wahre Folgerung. Die anderen liefern nur Wahrscheinliches oder Hypothesen.
? „Der Server ist langsam und die Platte voll, also liegt es vermutlich an der Platte.“ Welche Schlussweise?
- Deduktion
- vollständige Induktion
+ Abduktion
- Falsifikation
> Schluss vom Befund auf die beste Erklärung. Die Vermutung muss danach geprüft werden.
? Was verlangt Popper von einer wissenschaftlichen Aussage?
- dass sie bewiesen ist
- dass sie von Fachleuten anerkannt ist
+ dass sie falsifizierbar ist
- dass sie durch viele Beispiele bestätigt ist
> Sie muss prinzipiell an einer Beobachtung scheitern können. Endgültig verifizieren kann man Allaussagen durch Beobachtung nie.
? Was ist die mathematische vollständige Induktion wissenschaftstheoretisch?
- eine philosophische Induktion
+ eine Deduktion
- eine Abduktion
- ein Experiment
> Sie folgt zwingend aus dem Induktionsprinzip, trotz des Namens.
? Was beschreibt Reliabilität?
- ob die Methode das Richtige misst
+ ob eine Messung bei Wiederholung dasselbe liefert
- ob verschiedene Personen zustimmen
- ob das Ergebnis veröffentlicht ist
> Das Richtige messen ist Validität, gleiche Ergebnisse bei verschiedenen Personen Objektivität.

## dwi-3
? Was beschreibt eine Spezifikation?
+ was ein Programm leisten soll, unabhängig davon, wie
- den Quelltext eines Programms
- die Laufzeit auf einem bestimmten Rechner
- die Benutzeroberfläche
> Die Spezifikation trennt das Was vom Wie, oft als Vor- und Nachbedingung.
? Ein Programm ist gegen seine Spezifikation bewiesen korrekt. Was kann trotzdem falsch sein?
- nichts, ein Beweis schließt alle Fehler aus
+ die Spezifikation selbst
- die Logik des Beweises, weil Beweise nie sicher sind
- die Rechenregeln der Mathematik
> Ein Beweis zeigt nur Übereinstimmung mit der Spezifikation. Beschreibt die Spezifikation das Falsche, hilft er nicht.
? Was besagt die Unentscheidbarkeit des Halteproblems?
- Manche Programme halten nie an.
+ Kein Algorithmus entscheidet für jedes Programm und jede Eingabe, ob es anhält.
- Man kann nie beweisen, dass ein Programm anhält.
- Computer können keine Endlosschleifen erkennen.
> Für einzelne Programme kann man das Anhalten oft beweisen. Es gibt nur kein allgemeines Verfahren für alle.
? Wofür dient eine Schleifeninvariante?
- um die Schleife schneller zu machen
+ um per Induktion über die Durchläufe die Korrektheit zu zeigen
- um Endlosschleifen zu verhindern
- um Variablen zu deklarieren
> Sie gilt am Anfang, bleibt bei jedem Durchlauf erhalten und ergibt am Ende die Nachbedingung.

## dwi-4
? Was ist Validierung?
- prüfen, ob das System zur Spezifikation passt
+ prüfen, ob das richtige System für den Bedarf gebaut wird
- den Code formatieren
- einen Beweis führen
> Validierung: das Richtige bauen. Verifikation: es richtig bauen.
? Welches Prinzip verbirgt das Innenleben eines Moduls hinter einer Schnittstelle?
- Brute Force
- Wiederverwendung
+ Geheimnisprinzip
- Redundanz
> Das Geheimnisprinzip (Information Hiding) erlaubt, das Innere zu ändern, ohne Nutzer des Moduls anzupassen.
? Wann ist ein iteratives Vorgehen meist besser als ein sequenzielles?
+ wenn die Anforderungen unklar sind und sich ändern
- wenn alles von Anfang an feststeht
- wenn es keine Nutzer gibt
- nie
> Kurze Runden mit Feedback machen Änderungen billig.
? Mehr lokale Daten machen eine App offline nutzbar, kosten aber Speicher. Was ist das?
- ein Programmierfehler
+ ein Trade-off
- ein Paradigmenwechsel
- eine Falsifikation
> Zielkonflikt, der je nach Anforderungen anders entschieden wird und begründet werden sollte.

## dwi-5
? Im Experiment „Version der Suchfunktion gegen Antwortzeit“: Was ist die unabhängige Variable?
+ die Version der Suchfunktion
- die Antwortzeit
- die Serverlast
- die Anzahl der Wiederholungen
> Was ich gezielt verändere, ist unabhängig. Die Antwortzeit ist die abhängige Variable, die Serverlast eine Störvariable.
? Wer mehr Kaffee trinkt, hat mehr ECTS. Was ist der wichtigste Einwand?
- Die Stichprobe ist sicher zu groß.
+ Korrelation beweist keine Kausalität, eine dritte Größe kann beides erklären.
- Kaffee ist keine messbare Größe.
- Es fehlt ein formaler Beweis.
> Zum Beispiel mehr Lernstunden führen zu beidem.
? Was ist interne Validität?
- Übertragbarkeit auf andere Situationen
+ der gemessene Effekt liegt wirklich an der unabhängigen Variable
- gleiche Ergebnisse bei Wiederholung
- Veröffentlichung in einer internen Zeitschrift
> Übertragbarkeit wäre externe Validität, Wiederholbarkeit Reliabilität.
? Welche Methode passt, um zu verstehen, wie Menschen tatsächlich mit einem System arbeiten?
- Laufzeitbeweis
- Benchmark
+ Beobachtung und Interviews
- Model Checking
> Qualitative Methoden zeigen Abläufe und Probleme, die Zahlen allein nicht zeigen.

## dwi-6
? Welche drei Merkmale nennt Stachowiak für Modelle?
+ Abbildung, Verkürzung, Pragmatik
- Abstraktion, Kapselung, Vererbung
- Syntax, Semantik, Pragmatik
- Hypothese, Theorie, Gesetz
> Ein Modell bildet ein Original ab, lässt Eigenschaften weg und ist für einen Zweck gemacht.
? Was folgt aus dem pragmatischen Merkmal?
- Jedes Modell ist falsch.
+ Ob ein Modell gut ist, hängt vom Zweck ab.
- Modelle müssen möglichst vollständig sein.
- Es gibt für jedes Original genau ein Modell.
> Ein U-Bahn-Netzplan ist für Fahrgäste gut und für die Gleiswartung unbrauchbar.
? Ein Bauplan, nach dem ein System gebaut wird, ist ein … Modell.
- deskriptives
+ präskriptives
- prädiktives
- empirisches
> Präskriptive Modelle schreiben vor, wie die Wirklichkeit werden soll.
? Welches Beispiel zeigt, dass Abstraktionen nicht perfekt dicht sind?
+ $0.1 + 0.2$ ergibt in Fließkommaarithmetik meist nicht genau $0.3$.
- $1 + 1 = 2$ in jeder Programmiersprache.
- Variablen haben Namen.
- Programme werden kompiliert.
> Fließkommazahlen modellieren reelle Zahlen nur näherungsweise.

## dwi-7
? Was ist die erste Phase nach Polya?
+ das Problem verstehen
- einen Plan ausführen
- das Ergebnis prüfen
- ein Programm schreiben
> Verstehen, Plan, Ausführen, Rückschau.
? Münzwerte $1, 3, 4$, Betrag $6$: Was liefert die Greedy-Strategie?
- $3 + 3$, also optimal
+ $4 + 1 + 1$, also nicht optimal
- keine Lösung
- $1 + 1 + 1 + 1 + 1 + 1$
> Lokal beste Wahl ist nicht automatisch global optimal.
? Wann passt dynamische Programmierung?
- wenn der Suchraum winzig ist
+ wenn sich Teilprobleme überlappen und Teilergebnisse wiederverwendet werden können
- wenn man eine Faustregel will
- wenn es keine Teilprobleme gibt
> Gespeicherte Teilergebnisse sparen Rechenzeit, kosten aber Speicher.
? Was gehört zu Computational Thinking nach Wing?
- nur das Programmieren in einer bestimmten Sprache
+ Zerlegung, Mustererkennung, Abstraktion, Algorithmen
- Auswendiglernen von Syntax
- die Bedienung von Office-Programmen
> Gemeint ist eine Denkweise, die über das Programmieren hinaus nützlich ist.

## dwi-8
? Was bedeutet Dual Use?
- ein System hat zwei Benutzer
+ dieselbe Technik kann für nützliche und schädliche Zwecke eingesetzt werden
- ein Programm läuft auf zwei Plattformen
- doppelte Datensicherung
> Gestalter müssen deshalb auch an Zweckentfremdung denken.
? Was beschreibt das Collingridge-Dilemma?
+ Früh ist eine Technik leicht änderbar, aber ihre Folgen sind unklar; später ist es umgekehrt.
- Mehr Rechenleistung macht Software langsamer.
- Daten können nie anonym sein.
- Jedes System hat Fehler.
> Ein Grund, Folgen früh und bewusst zu bedenken.
? Ein Modell wird mit verzerrten Daten trainiert. Was ist zu erwarten?
- Die Verzerrung verschwindet beim Training.
+ Das Modell kann die Verzerrung übernehmen, auch ohne Absicht.
- Das Modell wird automatisch fair.
- Es betrifft nur die Rechenzeit.
> Bias in Daten wird zu Bias in Entscheidungen.
? Warum gilt Technik als nicht neutral?
- weil sie immer schadet
+ weil Gestaltungsentscheidungen festlegen, was leicht und was schwer ist, und andere betreffen
- weil Computer Meinungen haben
- weil sie Geld kostet
> Standardeinstellungen, Pflichtfelder und Formulare transportieren Werte.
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
