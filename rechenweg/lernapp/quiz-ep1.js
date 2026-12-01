/* Feste Quizfragen EP1. Format: "## kapitel-id", "? Frage", "+ richtig", "- falsch", "> Begründung". Code in <code>…</code>, Sonderzeichen als HTML-Entities. */
(function () {
  const RAW = String.raw`
## ep1-1
? Was erzeugt der Befehl <code>javac Hallo.java</code>?
+ die Bytecode-Datei <code>Hallo.class</code>
- Maschinencode für den Prozessor
- eine ausführbare <code>.exe</code>-Datei
- nichts, er startet das Programm direkt
> Der Compiler übersetzt in plattformunabhängigen Bytecode. Erst die JVM (<code>java Hallo</code>) führt ihn aus.
? Was gibt <code>System.out.println("Summe: " + 3 + 4);</code> aus?
+ <code>Summe: 34</code>
- <code>Summe: 7</code>
- <code>Summe: 3 4</code>
- einen Compilerfehler
> Ausgewertet wird von links nach rechts: <code>"Summe: " + 3</code> ist ein String, daran wird <code>4</code> angehängt.
? Was gibt <code>System.out.println(3 + 4 + "x" + 3 + 4);</code> aus?
+ <code>7x34</code>
- <code>34x34</code>
- <code>7x7</code>
- <code>34x7</code>
> Links stehen zwei <code>int</code>s, also zuerst <code>3 + 4 = 7</code>. Ab dem String wird nur noch verkettet.
? Welcher Fehler ist ein Laufzeitfehler?
+ <code>int n = 5 / 0;</code>
- <code>int n = "5";</code>
- ein fehlender Strichpunkt
- Zugriff auf eine nicht deklarierte Variable
> Die Ganzzahldivision durch 0 wirft erst beim Ausführen eine <code>ArithmeticException</code>. Die anderen drei verhindert schon der Compiler.
? Wie muss die Datei heißen, die <code>public class Rechner</code> enthält?
+ <code>Rechner.java</code>
- <code>rechner.java</code>
- beliebig, Hauptsache Endung <code>.java</code>
- <code>Rechner.class</code>
> Eine öffentliche Klasse muss in einer gleichnamigen Datei stehen, Groß- und Kleinschreibung zählt.

## ep1-2
? Was gibt <code>System.out.println(Integer.MAX_VALUE + 1);</code> aus?
+ <code>-2147483648</code>
- <code>2147483648</code>
- eine <code>ArithmeticException</code>
- <code>Infinity</code>
> Ganzzahlarithmetik läuft im Zweierkomplement still über: aus <code>0111…1</code> plus 1 wird <code>1000…0</code>, das ist der kleinste <code>int</code>.
? Was gibt <code>System.out.println(0.1 + 0.2 == 0.3);</code> aus?
+ <code>false</code>
- <code>true</code>
- einen Compilerfehler
- es hängt vom Betriebssystem ab
> 0.1 und 0.2 sind binär periodisch und nicht exakt speicherbar; die Summe ist <code>0.30000000000000004</code>. Gleitkommazahlen mit Toleranz vergleichen.
? Welche Zeile kompiliert?
+ <code>long x = 3000000000L;</code>
- <code>int x = 3.0;</code>
- <code>float x = 3.5;</code>
- <code>char x = "a";</code>
> Ohne <code>L</code> wäre das Literal ein zu großer <code>int</code>. <code>3.0</code> und <code>3.5</code> sind <code>double</code>, <code>"a"</code> ist ein String.
? Was gibt <code>char c = 'A'; System.out.println(c + 1);</code> aus?
+ <code>66</code>
- <code>B</code>
- <code>A1</code>
- einen Compilerfehler
> Bei <code>+</code> wird <code>char</code> zu <code>int</code> erweitert; <code>'A'</code> ist 65. Für <code>B</code> bräuchte es <code>(char) (c + 1)</code>.
? Was gibt <code>System.out.println((byte) 200);</code> aus?
+ <code>-56</code>
- <code>200</code>
- <code>127</code>
- eine Exception
> Es bleiben die unteren 8 Bit <code>1100 1000</code>, im Zweierkomplement $200 - 256 = -56$.

## ep1-3
? Welchen Wert hat <code>-7 / 2</code> in Java?
+ <code>-3</code>
- <code>-4</code>
- <code>-3.5</code>
- <code>3</code>
> Die Ganzzahldivision schneidet in Richtung 0 ab.
? Welchen Wert hat <code>-7 % 3</code> in Java?
+ <code>-1</code>
- <code>2</code>
- <code>1</code>
- <code>-2</code>
> Der Rest hat das Vorzeichen des Dividenden: $-7 = (-2) \cdot 3 + (-1)$.
? Was gibt <code>int i = 5; int a = i++ + ++i; System.out.println(a + " " + i);</code> aus?
+ <code>12 7</code>
- <code>11 7</code>
- <code>12 6</code>
- <code>10 7</code>
> <code>i++</code> liefert 5 (danach ist <code>i</code> 6), <code>++i</code> erhöht auf 7 und liefert 7. Summe 12.
? Was ist <code>(double) (7 / 2)</code>?
+ <code>3.0</code>
- <code>3.5</code>
- <code>3</code>
- <code>4.0</code>
> Die Klammer wird zuerst ausgewertet: <code>7 / 2</code> ist die Ganzzahldivision 3, erst dann der Cast. Mit <code>(double) 7 / 2</code> käme 3.5 heraus.
? Warum wirft <code>n != 0 &amp;&amp; 10 / n &gt; 1</code> für <code>n = 0</code> keine Exception?
+ Weil <code>&amp;&amp;</code> kurzschließt und die rechte Seite gar nicht auswertet.
- Weil Java Division durch 0 bei <code>int</code> erlaubt.
- Weil <code>10 / 0</code> als <code>Infinity</code> gilt.
- Weil der Compiler den Ausdruck wegoptimiert.
> Die linke Seite ist <code>false</code>, damit steht das Ergebnis fest. Mit dem einfachen <code>&amp;</code> würde beides ausgewertet.

## ep1-4
? Was gibt der Code aus? <code>int n = 1; switch (n) { case 1: System.out.print("a"); case 2: System.out.print("b"); break; default: System.out.print("c"); }</code>
+ <code>ab</code>
- <code>a</code>
- <code>abc</code>
- <code>c</code>
> Ohne <code>break</code> läuft das klassische <code>switch</code> in den nächsten Fall weiter (fall-through) bis zum <code>break</code>.
? Was gibt <code>int x = 5; if (x &gt; 10) if (x &gt; 20) System.out.print("A"); else System.out.print("B");</code> aus?
+ nichts
- <code>B</code>
- <code>A</code>
- <code>AB</code>
> Das <code>else</code> gehört zum inneren <code>if</code>. Da schon <code>x &gt; 10</code> falsch ist, wird alles übersprungen.
? Was passiert bei <code>if (x &gt; 0); { System.out.print("pos"); }</code> mit <code>x = -3</code>?
+ <code>pos</code> wird trotzdem ausgegeben.
- Nichts wird ausgegeben.
- Compilerfehler wegen des Strichpunkts.
- Endlosschleife.
> Der Strichpunkt ist eine leere Anweisung und bildet den ganzen <code>if</code>-Körper. Der Block danach läuft immer.
? Mit welchem Typ funktioniert <code>switch</code> nicht?
+ <code>double</code>
- <code>String</code>
- <code>char</code>
- <code>int</code>
> <code>switch</code> geht mit ganzzahligen Typen bis <code>int</code>, <code>char</code>, <code>String</code> und Aufzählungen, nicht mit <code>long</code>, <code>double</code>, <code>boolean</code>.
? Was liefert <code>int a = -4; int r = a &lt; 0 ? -a : a;</code> für <code>r</code>?
+ <code>4</code>
- <code>-4</code>
- <code>0</code>
- einen Compilerfehler
> Der Bedingungsoperator liefert den Betrag: Bedingung wahr, also <code>-a = 4</code>.

## ep1-5
? Wie oft läuft <code>for (int i = 3; i &lt;= 10; i++)</code>?
+ 8-mal
- 7-mal
- 10-mal
- 11-mal
> Von $a$ bis einschließlich $b$ sind es $b - a + 1 = 8$ Durchläufe.
? Wie oft läuft der Körper von <code>int j = 10; do { j++; } while (j &lt;= 3);</code>?
+ einmal
- keinmal
- dreimal
- unendlich oft
> Die <code>do-while</code>-Schleife prüft die Bedingung erst nach dem Körper.
? Was gibt <code>for (int n = 1; n &lt;= 6; n++) { if (n % 2 == 0) continue; System.out.print(n); }</code> aus?
+ <code>135</code>
- <code>246</code>
- <code>1</code>
- <code>123456</code>
> <code>continue</code> überspringt den Rest des Durchlaufs für gerade Zahlen; die Schleife läuft weiter.
? Welchen Wert hat <code>count</code> nach <code>for (int i = 0; i &lt; 4; i++) for (int j = i; j &lt; 4; j++) count++;</code> (Start 0)?
+ <code>10</code>
- <code>16</code>
- <code>6</code>
- <code>4</code>
> Die innere Schleife läuft 4, 3, 2, 1 Mal, zusammen 10.
? Was beschreibt eine Schleifeninvariante?
+ eine Aussage, die vor jeder Prüfung der Schleifenbedingung gilt
- eine Variable, die sich in der Schleife nie ändert
- die Anzahl der Durchläufe
- eine Bedingung, die die Schleife beendet
> Mit Invariante und Abbruchbedingung beweist man das Ergebnis. Die Variante (z. B. $n - i$) zeigt die Terminierung.

## ep1-6
? Was gibt der Code aus? <code>static void f(int x) { x = 10; }</code> und in <code>main</code>: <code>int a = 1; f(a); System.out.print(a);</code>
+ <code>1</code>
- <code>10</code>
- <code>0</code>
- einen Compilerfehler
> Java übergibt immer eine Kopie des Wertes (call by value). Die Änderung betrifft nur den Parameter.
? Wann ist Überladen von Methoden erlaubt?
+ wenn sich die Parameterlisten in Anzahl oder Typen unterscheiden
- wenn sich nur der Rückgabetyp unterscheidet
- wenn sich nur die Parameternamen unterscheiden
- nie, Methodennamen müssen eindeutig sein
> Der Compiler unterscheidet Aufrufe nur über die Argumente. Ein anderer Rückgabetyp allein reicht nicht.
? Es gibt <code>f(int)</code> und <code>f(double)</code>. Welche wird bei <code>f(5L)</code> gewählt?
+ <code>f(double)</code>
- <code>f(int)</code>
- keine, Compilerfehler
- beide nacheinander
> <code>long</code> kann nicht ohne Cast zu <code>int</code> werden, aber automatisch zu <code>double</code> erweitert werden.
? Was liegt in einem Stack-Frame?
+ Parameter, lokale Variablen und Rücksprungadresse eines Aufrufs
- alle Objekte und Arrays des Programms
- der Bytecode der Methode
- nur der Rückgabewert
> Objekte und Arrays liegen im Heap. Im Frame stehen nur Referenzen darauf.
? Eine Methode mit Rückgabetyp <code>int</code> hat nur in einem <code>if</code>-Zweig ein <code>return</code>. Was passiert?
+ Compilerfehler „missing return statement“
- Sie liefert im anderen Fall automatisch 0.
- Laufzeitfehler, falls der andere Zweig läuft.
- Sie liefert im anderen Fall <code>null</code>.
> Jeder mögliche Weg durch eine Methode mit Rückgabewert muss mit <code>return wert;</code> enden.

## ep1-7
? Was ist <code>"Informatik".substring(2, 5)</code>?
+ <code>"for"</code>
- <code>"form"</code>
- <code>"nfo"</code>
- <code>"forma"</code>
> Von Index 2 bis ausschließlich 5, also Länge $5 - 2 = 3$.
? Was gibt <code>String s = "In"; System.out.println(s.charAt(0) + s.charAt(1));</code> aus?
+ <code>183</code>
- <code>In</code>
- <code>I n</code>
- einen Compilerfehler
> Zwei <code>char</code>s werden als Zahlen addiert: 73 + 110. Mit <code>"" +</code> davor entstünde <code>In</code>.
? Wie vergleicht man zwei Strings <code>a</code> und <code>b</code> auf gleichen Inhalt?
+ <code>a.equals(b)</code>
- <code>a == b</code>
- <code>a = b</code>
- <code>a.length() == b.length()</code>
> <code>==</code> vergleicht bei Referenztypen, ob dasselbe Objekt gemeint ist. Das kann bei gleichem Inhalt <code>false</code> sein.
? Welcher Aufruf wirft für <code>s = "abc"</code> eine Exception?
+ <code>s.charAt(3)</code>
- <code>s.substring(3)</code>
- <code>s.substring(1, 1)</code>
- <code>s.charAt(2)</code>
> Gültige Indizes für <code>charAt</code> sind 0 bis <code>length() - 1</code>. <code>substring(3)</code> liefert den leeren String.
? Was bedeutet „Strings sind unveränderlich“?
+ Keine Methode ändert ein bestehendes String-Objekt; Verkettung erzeugt ein neues.
- Eine String-Variable kann nach der Initialisierung nicht neu zugewiesen werden.
- Strings können nur Konstanten enthalten.
- Strings werden mit <code>final</code> deklariert.
> <code>s = s + "x"</code> ist erlaubt: Die Variable zeigt danach auf ein neues Objekt, das alte bleibt unverändert.

## ep1-8
? Was gibt <code>int[] x = {1, 2, 3}; int[] y = x; y[0] = 9; System.out.print(x[0]);</code> aus?
+ <code>9</code>
- <code>1</code>
- <code>0</code>
- einen Compilerfehler
> <code>y = x</code> kopiert nur die Referenz. Beide Variablen zeigen auf dasselbe Array.
? Welchen Startwert hat ein Element von <code>new String[3]</code>?
+ <code>null</code>
- <code>""</code>
- <code>"null"</code>
- undefiniert, Lesen ist ein Fehler
> Arrays von Referenztypen werden mit <code>null</code> gefüllt, <code>int</code>-Arrays mit 0, <code>boolean</code>-Arrays mit <code>false</code>.
? Eine Methode macht <code>arr[0] = 7; arr = new int[3]; arr[1] = 8;</code> mit ihrem Parameter. Der Aufrufer übergab <code>{1, 1, 1}</code>. Was sieht er danach?
+ <code>[7, 1, 1]</code>
- <code>[1, 1, 1]</code>
- <code>[7, 8, 1]</code>
- <code>[0, 8, 0]</code>
> Die Änderung am Inhalt wirkt außen. Danach zeigt nur die lokale Kopie der Referenz auf ein neues Array.
? Wie viele Spalten hat Zeile 1 von <code>int[][] g = new int[3][];</code> nach <code>g[1] = new int[5];</code>?
+ 5
- 3
- 0
- 15
> Ein 2D-Array ist ein Array von Arrays. Jede Zeile kann eine eigene Länge haben: <code>g[1].length</code> ist 5.
? Was ist <code>a.length</code> bzw. <code>s.length()</code>?
+ Attribut bei Arrays, Methode bei Strings
- Methode bei Arrays, Attribut bei Strings
- beides Methoden
- beides Attribute
> Bei Arrays ohne Klammern, bei Strings mit. Eine häufige Quelle für Compilerfehler.

## ep1-9
? Was ist die Voraussetzung für die binäre Suche?
+ Das Array ist sortiert.
- Das Array hat keine doppelten Werte.
- Die Länge ist eine Zweierpotenz.
- Das gesuchte Element ist sicher enthalten.
> Nur in einem sortierten Array sagt der Vergleich mit der Mitte, in welcher Hälfte weitergesucht werden muss.
? Wie viele Vergleichsrunden braucht die binäre Suche bei einer Million Elementen höchstens ungefähr?
+ 20
- 1000
- 500 000
- 1 000 000
> $\log_2 10^6 \approx 20$. Die lineare Suche bräuchte bis zu einer Million Vergleiche.
? Welches Verfahren bleibt auch auf einem schon sortierten Array quadratisch?
+ Selection Sort
- Insertion Sort
- Bubble Sort mit Abbruch, wenn nicht getauscht wurde
- binäre Suche
> Selection Sort sucht das Minimum immer im ganzen Rest. Insertion Sort und Bubble Sort mit Abbruch sind im besten Fall linear.
? Wie sieht <code>{5, 1, 4, 2, 8}</code> nach dem ersten Durchlauf von Bubble Sort aus?
+ <code>1 4 2 5 8</code>
- <code>1 5 4 2 8</code>
- <code>1 2 4 5 8</code>
- <code>1 4 5 2 8</code>
> Benachbarte Paare werden getauscht: 5 wandert bis vor die 8, die bleibt.
? Was bedeutet „stabiles Sortierverfahren“?
+ Gleiche Schlüssel behalten ihre ursprüngliche Reihenfolge.
- Es läuft immer in $O(n \log n)$.
- Es braucht keinen Zusatzspeicher.
- Es liefert bei jeder Eingabe dasselbe Ergebnis.
> Wichtig, wenn man nacheinander nach mehreren Kriterien sortiert. Insertion und Bubble Sort sind stabil, Selection Sort nicht.

## ep1-10
? Was liefert <code>static int f(int n) { if (n == 0) return 0; return n + f(n - 1); }</code> für <code>f(4)</code>?
+ <code>10</code>
- <code>4</code>
- <code>24</code>
- einen <code>StackOverflowError</code>
> $4 + 3 + 2 + 1 + 0 = 10$.
? Was passiert bei der Fakultätsmethode mit Basisfall <code>n == 0</code> beim Aufruf mit <code>-1</code>?
+ <code>StackOverflowError</code>
- Sie liefert 1.
- Sie liefert 0.
- Compilerfehler
> Der Basisfall wird nie erreicht: $-1, -2, -3, \dots$ Die Frames füllen den Stapel.
? Was gibt <code>static void z(int n) { if (n == 0) return; System.out.print(n); z(n - 1); System.out.print(n); }</code> bei <code>z(3)</code> aus?
+ <code>321123</code>
- <code>123321</code>
- <code>321</code>
- <code>333</code>
> Die erste Ausgabe passiert auf dem Hinweg, die zweite auf dem Rückweg in umgekehrter Reihenfolge.
? Wie viele Züge brauchen die Türme von Hanoi mit 4 Scheiben?
+ 15
- 16
- 8
- 7
> $Z(n) = 2 Z(n-1) + 1$, also $Z(n) = 2^n - 1 = 15$.
? Warum ist die naive rekursive Fibonacci-Methode so langsam?
+ Sie berechnet dieselben Teilprobleme immer wieder; die Zahl der Aufrufe wächst exponentiell.
- Rekursion ist in Java grundsätzlich langsam.
- Sie läuft über, weil <code>int</code> zu klein ist.
- Sie hat keinen Basisfall.
> Im Aufrufbaum von <code>fib(n)</code> kommt etwa <code>fib(n - 2)</code> zweimal vor. Iterativ geht es in $O(n)$.

## ep1-11
? Welche Laufzeit hat <code>for (int i = 1; i &lt; n; i = i * 2) s++;</code>?
+ $O(\log n)$
- $O(n)$
- $O(n^2)$
- $O(1)$
> <code>i</code> verdoppelt sich, nach etwa $\log_2 n$ Schritten ist <code>n</code> erreicht.
? Welche Laufzeit haben zwei verschachtelte Schleifen, äußere bis $n$, innere von <code>i</code> bis $n$?
+ $O(n^2)$
- $O(n)$
- $O(n \log n)$
- $O(2^n)$
> Zusammen $\frac{n(n+1)}{2}$ Durchläufe; konstante Faktoren fallen weg.
? Ein $\Theta(n^2)$-Algorithmus braucht für $n = 1000$ eine Sekunde. Wie lange ungefähr für $n = 3000$?
+ 9 Sekunden
- 3 Sekunden
- 6 Sekunden
- 27 Sekunden
> Dreifache Eingabe, quadratisches Wachstum: $3^2 = 9$.
? Was heißt $f \in O(g)$?
+ Es gibt $c > 0$ und $n_0$ mit $f(n) \le c \cdot g(n)$ für alle $n \ge n_0$.
- $f(n) = g(n)$ für alle großen $n$.
- $f$ wächst schneller als $g$.
- $f(n) \ge c \cdot g(n)$ für alle $n$.
> $f$ wächst höchstens so schnell wie $g$, bis auf einen konstanten Faktor. Die Untergrenze heißt $\Omega$.
? Welche Laufzeit hat das Aufbauen eines Strings der Länge $n$ mit <code>r = r + c</code> in einer Schleife?
+ $O(n^2)$
- $O(n)$
- $O(\log n)$
- $O(1)$
> Jede Verkettung kopiert den bisherigen String: $1 + 2 + \dots + n$ Zeichen.

## ep1-12
? Was liefert <code>a == c</code> nach <code>Punkt a = new Punkt(1, 2); Punkt c = a;</code>?
+ <code>true</code>
- <code>false</code>
- einen Compilerfehler
- hängt vom Inhalt ab
> <code>c = a</code> kopiert die Referenz. Beide zeigen auf dasselbe Objekt.
? Was ist ein Konstruktor?
+ eine Methode ohne Rückgabetyp mit dem Namen der Klasse, die ein neues Objekt initialisiert
- eine <code>static</code>-Methode, die die Klasse lädt
- eine Methode, die ein Objekt löscht
- jede Methode mit Rückgabetyp <code>void</code>
> Er wird bei <code>new Punkt(1, 2)</code> aufgerufen und setzt die Felder.
? Was passiert bei einem Methodenaufruf auf einer Variable mit Wert <code>null</code>?
+ <code>NullPointerException</code>
- Die Methode wird übersprungen.
- Sie liefert 0.
- Compilerfehler
> <code>null</code> heißt „kein Objekt“. Typisch bei Elementen eines frisch erzeugten <code>String</code>-Arrays.
? Was bedeutet <code>this.x = x;</code> im Konstruktor?
+ Das Feld <code>x</code> des Objekts bekommt den Wert des Parameters <code>x</code>.
- Der Parameter bekommt den Wert des Feldes.
- Es ist wirkungslos, weil beide gleich heißen.
- Es erzeugt eine neue lokale Variable.
> Der Parameter verdeckt das Feld; <code>this.x</code> greift ausdrücklich auf das Feld zu.
? Worin unterscheidet sich eine <code>static</code>-Methode von einer Objektmethode?
+ Sie gehört zur Klasse und hat kein <code>this</code>.
- Sie darf keine Parameter haben.
- Sie darf nichts zurückgeben.
- Sie kann nur einmal aufgerufen werden.
> Objektmethoden ruft man auf einem Objekt auf, z. B. <code>s.length()</code>. <code>static</code>-Methoden direkt über die Klasse.

## ep1-13
? Welcher Testfall deckt bei <code>for (int i = s.length() - 1; i &gt; 0; i--)</code> (letztes Vorkommen suchen) den Fehler auf?
+ gesuchtes Zeichen steht nur an Index 0
- gesuchtes Zeichen steht am Ende
- gesuchtes Zeichen kommt zweimal vor
- ein langer String
> Wegen <code>i &gt; 0</code> wird Index 0 nie geprüft. Randfälle wie das erste und letzte Element gehören in jeden Test.
? Welche Exception wirft <code>int[] a = new int[3]; a[3] = 1;</code>?
+ <code>ArrayIndexOutOfBoundsException</code>
- <code>NullPointerException</code>
- <code>ArithmeticException</code>
- keine, das Array wächst
> Gültige Indizes sind 0 bis 2. Arrays haben eine feste Länge.
? Was kann ein Test grundsätzlich nicht zeigen?
+ dass ein Programm fehlerfrei ist
- dass ein Programm einen Fehler hat
- dass ein Programm für eine Eingabe das Richtige liefert
- dass ein Programm kompiliert
> Testen zeigt nur die Anwesenheit von Fehlern (Dijkstra). Für Korrektheit braucht es eine Begründung, etwa eine Invariante.
? Was macht „Step Into“ im IntelliJ-Debugger?
+ springt in die Methode, die in der aktuellen Zeile aufgerufen wird
- führt die Zeile aus, ohne in Methoden hineinzuspringen
- läuft bis zum Ende der aktuellen Methode
- beendet das Programm
> „Step Over“ führt die Zeile als Ganzes aus, „Step Out“ läuft bis zur Rückkehr aus der Methode.
? Im Teststil hat eine Methode einen Compilerfehler. Was ist die Folge laut Informationsblatt?
+ 0 Punkte für diese Methode
- Abzug von einem Punkt
- der ganze Test wird mit 0 bewertet
- keine, der Fehler wird ignoriert
> Teilpunkte gibt es nur für übersetzbare Methoden. Daher vor der Abgabe alles kompilieren.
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
