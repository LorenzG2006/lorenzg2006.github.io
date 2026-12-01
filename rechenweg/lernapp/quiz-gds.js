/* Feste Quizfragen GDS (192.134). Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Formeln in $…$. */
(function () {
  const RAW = String.raw`
## gds-1
? Welchen Wert hat das 8-Bit-Muster $11111111$ im Zweierkomplement?
- $-127$
+ $-1$
- $255$
- $-128$
> Im Zweierkomplement ist $1\ldots1$ immer $-1$: Invertieren ergibt $0\ldots0$, plus 1 ergibt den Betrag 1.
? Welcher Wertebereich gilt für $n$-Bit-Zweierkomplement?
- $-(2^{n-1}-1)$ bis $2^{n-1}-1$
+ $-2^{n-1}$ bis $2^{n-1}-1$
- $0$ bis $2^n-1$
- $-2^{n}$ bis $2^{n}$
> Es gibt genau eine Null, deshalb ist der negative Bereich um eins größer als der positive.
? Ein Bitmuster mit Wert 100 (vorzeichenlos) ist in Exzess-64 codiert. Welche Zahl stellt es dar?
+ $36$
- $164$
- $-36$
- $100$
> Bei der Exzessdarstellung gilt: Wert = Bitmuster $-$ Exzess $= 100 - 64 = 36$.
? Was gilt für die IEEE-754-Single-Darstellung (32 Bit)?
- 1 Vorzeichenbit, 7 Exponentenbits, 24 Mantissenbits, Bias 63
+ 1 Vorzeichenbit, 8 Exponentenbits, 23 Mantissenbits, Bias 127
- 1 Vorzeichenbit, 11 Exponentenbits, 20 Mantissenbits, Bias 1023
- 2 Vorzeichenbits, 8 Exponentenbits, 22 Mantissenbits, Bias 128
> Die führende 1 der normalisierten Mantisse wird nicht gespeichert (hidden bit).
? Wozu dient das Sticky-Bit bei der Gleitkomma-Rundung?
- Es speichert das Vorzeichen des Ergebnisses.
+ Es merkt sich, ob rechts vom Round-Bit noch irgendeine 1 weggeschoben wurde.
- Es zeigt einen Überlauf des Exponenten an.
- Es ist die führende 1 der Mantisse.
> Mit Guard, Round und Sticky lässt sich exakt entscheiden, ob auf- oder abgerundet wird, auch bei Gleichstand (round to nearest even).

## gds-2
? Welchen Informationsgehalt hat ein Ereignis mit Wahrscheinlichkeit $p = 1/8$?
- $1/8$ Bit
- $8$ Bit
+ $3$ Bit
- $0{,}375$ Bit
> $I = \log_2(1/p) = \log_2 8 = 3$.
? Ein Code hat Hamming-Distanz $d = 3$. Wie viele Bitfehler kann er sicher korrigieren?
- 0
+ 1
- 2
- 3
> Korrigierbar sind $\lfloor (d-1)/2 \rfloor = 1$ Fehler, erkennbar $d - 1 = 2$ Fehler.
? Wie ist die Redundanz eines Codes definiert?
+ $R = L - H$ (mittlere Codewortlänge minus Entropie)
- $R = H - L$
- $R = L \cdot H$
- $R = 1/H$
> Für einen Huffman-Code gilt $H \le L < H + 1$, also $0 \le R < 1$.
? Welche Aussage über präfixfreie Codes stimmt?
- Jeder eindeutig decodierbare Code ist präfixfrei.
+ Jeder präfixfreie Code ist eindeutig decodierbar.
- Präfixfreie Codes haben immer Blocklänge.
- Huffman-Codes sind nie präfixfrei.
> Bei präfixfreien Codes ist kein Codewort Anfang eines anderen, deshalb kann man sofort von links decodieren.
? Wo stehen beim Hamming-Code die Prüfbits?
- an den ungeraden Positionen
+ an den Positionen $1, 2, 4, 8, \ldots$ (Zweierpotenzen)
- am Ende des Codeworts
- an zufälligen Positionen
> Jedes Prüfbit deckt die Positionen ab, deren Binärdarstellung das entsprechende Bit gesetzt hat. Das Syndrom ergibt direkt die Fehlerposition.

## gds-3
? Eine Formel ist widerlegbar. Was folgt daraus?
- Sie ist unerfüllbar.
+ Es gibt mindestens eine Interpretation, unter der sie falsch ist.
- Sie ist unter keiner Interpretation wahr.
- Sie ist gültig.
> Widerlegbar heißt: nicht gültig. Erfüllbar kann sie trotzdem sein.
? Wann gilt $F \models G$?
- wenn $F \land G$ erfüllbar ist
+ wenn $F \land \neg G$ unerfüllbar ist
- wenn $F \lor G$ gültig ist
- wenn $G \to F$ gültig ist
> $G$ folgt aus $F$ genau dann, wenn jedes Modell von $F$ auch Modell von $G$ ist.
? Welche Formel ist in KNF?
+ $(A \lor \neg B) \land (B \lor C)$
- $(A \land B) \lor C$
- $\neg(A \lor B)$
- $A \to B$
> KNF ist eine Konjunktion von Klauseln, also Disjunktionen von Literalen.
? Was unterscheidet eine KDNF von einer DNF?
- Eine KDNF enthält keine Negationen.
+ In jedem Konjunktionsterm einer KDNF kommt jede Variable genau einmal vor.
- Eine KDNF hat höchstens zwei Terme.
- Es gibt keinen Unterschied.
> Die KDNF ist eindeutig, bis auf die Reihenfolge, und entsteht direkt aus den Einsen der Wahrheitstabelle.

## gds-4
? Wofür steht $\mathrm{ITE}(x, f_1, f_0)$?
+ if $x$ then $f_1$ else $f_0$, also $(x \land f_1) \lor (\neg x \land f_0)$
- $x \land f_1 \land f_0$
- $x \oplus f_1 \oplus f_0$
- $f_1$ genau dann, wenn $f_0$
> Jeder BDD-Knoten entspricht einem ITE-Term (Shannon-Zerlegung).
? Wann darf ein BDD-Knoten nach der Delete-Regel entfernt werden?
- wenn er nur eine eingehende Kante hat
+ wenn 0- und 1-Kante zum selben Nachfolger führen
- wenn er auf der untersten Ebene liegt
- nie
> Dann hängt die Funktion an dieser Stelle nicht von der Variable ab.
? Was besagt die Merge-Regel?
- Zwei beliebige Knoten dürfen zusammengelegt werden.
+ Knoten mit gleicher Variable und gleichen Nachfolgern werden zusammengefasst.
- Alle Terminale werden zu einem Knoten.
- Die Variablenreihenfolge darf geändert werden.
> Delete- und Merge-Regel bis zum Stillstand ergeben das reduzierte (geordnete) BDD.

## gds-5
? Welches Gatter allein reicht, um jede Boolesche Funktion zu bauen?
- AND
- OR
+ NAND
- XOR
> NAND ist funktional vollständig: $\neg x = x \text{ NAND } x$, und AND sowie OR lassen sich daraus bauen. Dasselbe gilt für NOR.
? Was liefert ein Halbaddierer?
+ Summe $s = a \oplus b$ und Übertrag $c = a \land b$
- Summe $s = a \lor b$ und Übertrag $c = a \oplus b$
- nur die Summe ohne Übertrag
- drei Ausgänge für $a$, $b$ und den Übertrag
> Ein Volladdierer berücksichtigt zusätzlich einen eingehenden Übertrag und besteht aus zwei Halbaddierern und einem OR.
? Was macht ein 1-zu-$2^n$-Decoder?
- Er addiert $n$ Bits.
+ Er setzt genau einen von $2^n$ Ausgängen, abhängig vom $n$-Bit-Eingang.
- Er speichert $n$ Bits.
- Er wählt einen von $n$ Eingängen aus.
> Das Auswählen eines Eingangs ist die Aufgabe des Multiplexers, das ist das Gegenstück.

## gds-6
? Wie übersetzt man „Alle Studierenden lernen“ korrekt?
- $\forall x\,(S(x) \land L(x))$
+ $\forall x\,(S(x) \to L(x))$
- $\exists x\,(S(x) \to L(x))$
- $\exists x\,(S(x) \land L(x))$
> Bei „alle … die …“ steht die Implikation, bei „es gibt … das …“ die Konjunktion.
? Was ist die Negation von $\forall x\, \exists y\; P(x, y)$?
- $\forall x\, \forall y\; \neg P(x, y)$
+ $\exists x\, \forall y\; \neg P(x, y)$
- $\exists x\, \exists y\; \neg P(x, y)$
- $\neg \forall x\, \neg \exists y\; P(x, y)$
> Beim Negieren wechselt jeder Quantor, und die Negation wandert nach innen.
? Was gehört zu einer Interpretation in der Prädikatenlogik?
+ ein nichtleeres Universum und die Bedeutung aller Konstanten-, Funktions- und Prädikatensymbole
- nur eine Belegung der Aussagenvariablen
- eine Wahrheitstabelle
- ein BDD
> Erst mit Universum und Symbolbedeutungen (plus Variablenbelegung bei freien Variablen) hat eine Formel einen Wahrheitswert.

## gds-7
? Was ist der Unterschied zwischen Moore- und Mealy-Automat?
+ Moore: Ausgabe hängt am Zustand; Mealy: Ausgabe hängt am Übergang
- Moore hat keine Ausgabe, Mealy schon
- Mealy ist immer nichtdeterministisch
- Es gibt keinen Unterschied
> Ein Mealy-Automat kommt daher oft mit weniger Zuständen aus.
? Wozu dient die Potenzmengenkonstruktion?
- um einen DEA zu minimieren
+ um aus einem NEA einen äquivalenten DEA zu bauen
- um ε-Übergänge hinzuzufügen
- um einen regulären Ausdruck zu bilden
> Jeder DEA-Zustand ist eine Menge von NEA-Zuständen. Endzustand ist jede Menge, die einen Endzustand des NEA enthält.
? Wie viele Zustände kann der DEA nach der Potenzmengenkonstruktion aus einem NEA mit $n$ Zuständen höchstens haben?
- $n$
- $2n$
- $n^2$
+ $2^n$
> In der Praxis entstehen meist nur die erreichbaren Teilmengen, oft viel weniger.

## gds-8
? Welche Sprache beschreibt der reguläre Ausdruck $(a|b)^*abb$?
+ alle Wörter über $\{a,b\}$, die auf $abb$ enden
- alle Wörter, die $abb$ enthalten
- nur das Wort $abb$
- alle Wörter, die mit $abb$ beginnen
> $(a|b)^*$ ist ein beliebiges Präfix, danach muss genau $abb$ folgen.
? Welche Sprache ist nicht regulär?
- $\{a^n : n \ge 0\}$
- alle Wörter mit gerader Anzahl $a$
+ $\{a^n b^n : n \ge 0\}$
- $(ab)^*$
> Für $a^n b^n$ müsste der Automat beliebig weit zählen. Sie ist aber kontextfrei.
? Wozu dient die Zustandselimination?
- um einen NEA in einen DEA umzuwandeln
+ um aus einem Automaten einen äquivalenten regulären Ausdruck zu gewinnen
- um Grammatiken zu minimieren
- um Petri-Netze zu analysieren
> Zustände werden einzeln entfernt, Schleifen am entfernten Zustand werden dabei zum Stern.

## gds-9
? Wann ist eine Transition in einem Petri-Netz aktiviert?
- wenn alle Nachstellen leer sind
+ wenn jede Vorstelle mindestens so viele Marken enthält, wie das Kantengewicht verlangt
- wenn mindestens eine Vorstelle eine Marke hat
- immer
> Beim Schalten werden Marken von den Vorstellen abgezogen und auf die Nachstellen gelegt, jeweils gemäß den Kantengewichten.
? Was beschreibt eine Markierung?
+ die Verteilung der Marken auf alle Stellen
- die Reihenfolge der Transitionen
- die Kantengewichte
- den Startzustand eines Automaten
> Erreichbare Markierungen entstehen durch Folgen von Schaltvorgängen.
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
