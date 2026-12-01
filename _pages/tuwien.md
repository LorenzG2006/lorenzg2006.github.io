---
layout: single
title: "Informatik an der TU Wien"
permalink: /tuwien/
author_profile: true
lang: de
excerpt: "Bachelorstudium Informatik an der TU Wien seit Oktober 2026: Lehrveranstaltungen, nächste Tests, Lernsystem, Aufnahme."
header:
  og_image: "tuwien/woche.png"
---

{% include base_path %}
{% assign heute = site.time | date: "%Y-%m-%d" %}

Seit Oktober 2026 studiere ich **Informatik (Bachelor, 033 521) an der TU Wien**. Hier ist alles an einer Stelle: welche Lehrveranstaltungen ich besuche, was als Nächstes ansteht und wie ich lerne.

<nav class="lva-nav">
  <a href="#naechstes">Als Nächstes</a><a href="#lehrveranstaltungen">Lehrveranstaltungen</a><a href="#lernsystem">So lerne ich</a><a href="#aufnahme">Aufnahme</a><a href="#erste-woche">Erste Woche</a>
</nav>

## Als Nächstes {#naechstes}

<ul class="tu-next">
{% assign n = 0 %}{% for t in site.data.tu_termine %}{% if t.von >= heute and n < 5 %}{% assign n = n | plus: 1 %}
  <li><span class="tu-badge">{{ t.kuerzel }}</span><span class="tu-next__date">{{ t.datum }}</span><a href="{{ '/tuwien/' | append: t.seite | append: '/' | relative_url }}">{{ t.titel }}</a>{% if t.info != "" %}<span class="tu-next__info">{{ t.info }}</span>{% endif %}</li>
{% endif %}{% endfor %}
{% if n == 0 %}  <li>Keine Tests oder Prüfungen eingetragen.</li>{% endif %}
</ul>

Alle Termine mit Countdown und Kalender-Export: [Rechenweg → Termine](/rechenweg/termine.html) (Login).

## Lehrveranstaltungen {#lehrveranstaltungen}

Jede Lehrveranstaltung hat eine eigene Seite mit Steckbrief, Terminen, Übungsplan und dem, was ich gelernt habe. Dazu kommen ein **Kompendium** (Stoffzusammenfassung) und, wo vorhanden, die gerechneten Lösungen in **Rechenweg** und interaktive Übungen in der **Lern-App**. Rechenweg und Lern-App brauchen ein Login, weil dort die Angaben der laufenden Übungen stehen.

{% assign sem = site.lva | group_by: "semester" | sort: "name" | reverse %}
{% for s in sem %}
{% assign jahr = s.name | slice: 0, 4 %}{% assign art = s.name | slice: 4, 1 %}
### {% if art == "W" %}Wintersemester{% else %}Sommersemester{% endif %} {{ jahr }}

<table class="tu-lva">
  <thead><tr><th>Kürzel</th><th>Lehrveranstaltung</th><th>Lernen</th></tr></thead>
  <tbody>
  {% assign sum_ects = 0 %}
  {% assign items = s.items | sort: "lva_nr" %}{% for l in items %}{% if l.unlisted %}{% continue %}{% endif %}
    {% if l.ects %}{% assign sum_ects = sum_ects | plus: l.ects %}{% endif %}
    {% assign key = l.url | split: "/" | last %}{% assign d = site.data.lva | where: "seite", key | first %}
    <tr>
      <td><span class="tu-badge">{{ l.kuerzel }}</span></td>
      <td><a href="{{ l.url | relative_url }}">{{ l.title }}</a><span class="tu-meta">{{ l.typ }} {{ l.lva_nr }} · {% if l.ects and l.ects != 0 %}{{ l.ects }} ECTS{% else %}ohne ECTS{% endif %}</span></td>
      <td class="tu-links">{% if d.kompendium %}<a href="{{ '/tuwien/' | append: d.kompendium | append: '/' | relative_url }}">Kompendium</a>{% endif %}{% if d.rechenweg_url %}<a href="{{ d.rechenweg_url }}">Rechenweg</a>{% endif %}{% if d.lernapp_url %}<a href="{{ d.lernapp_url }}">Lern-App</a>{% endif %}</td>
    </tr>
  {% endfor %}
    <tr><td></td><th>Summe: {{ sum_ects }} ECTS</th><td></td></tr>
  </tbody>
</table>
{% endfor %}

{% assign eima = site.data.lva | where: "id", "eima" | first %}
Zusätzlich im **Selbststudium**: <span class="tu-badge">{{ eima.kuerzel }}</span> {{ eima.name }} ({{ eima.nr }}), die Vertiefung zu MATHA: [Kompendium](/tuwien/{{ eima.kompendium }}/) · [Beweise und Selbsttest in Rechenweg]({{ eima.rechenweg_url }}).

## So lerne ich {#lernsystem}

<div class="tu-steps">
  <div><b>1 · LVA-Seite</b>Termine, Übungsplan mit den angesagten Aufgaben, Stand der Übungen.</div>
  <div><b>2 · Kompendium</b>Der Stoff zum Nachlesen: Definitionen, Sätze, Standardbeweise, typische Aufgaben.</div>
  <div><b>3 · Rechenweg</b>Jede Übungsaufgabe und jeder alte Test ausführlich gerechnet, dazu Lernanleitungen, Probetests und Karteikarten.</div>
  <div><b>4 · Lern-App</b>Interaktive Werkzeuge und Quizze, um Verfahren zu üben, bis sie automatisch laufen.</div>
</div>

Vor jedem Test arbeite ich die **Lernanleitung** in Rechenweg ab:
1. die angesagten Aufgaben ohne Lösung nachrechnen,
2. einen **alten Test als Generalprobe** in der Originalzeit schreiben,
3. jede Lücke mit einer ähnlichen Aufgabe schließen und im Kompendium nachlesen,
4. am Vortag die Checkliste durchgehen.

Auf den öffentlichen Seiten stehen nur eigene Notizen und eigener Code. Angaben und Lösungen liegen hinter dem Login.

## Aufnahmeverfahren {#aufnahme}

Für Informatik gibt es an der TU Wien ein Aufnahmeverfahren in drei Schritten:

| Datum | Schritt |
|---|---|
| 01.04.2026 | Anmeldung, Daten vervollständigen |
| 02.04.2026 | Registrierung mit Online-Self-Assessment |
| 13.07.2026 | Reihungstest |

Ergebnis: **Rang 40 von 645**, Studienplatz zugeteilt.

![Ergebnis des Reihungstests: Rang 40 von 645](/images/tuwien/rang.jpg)

## Die erste Woche {#erste-woche}

So sah mein Kalender in der ersten Studienwoche aus (KW 41, 5.–11. Oktober 2026):

![Wochenplan KW 41 mit acht Lehrveranstaltungen](/images/tuwien/woche.png)

[TU Wien im Portfolio](/portfolio/2026-10-01-tuwien/){: .btn .btn--inverse}
