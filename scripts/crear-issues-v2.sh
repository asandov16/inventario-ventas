#!/usr/bin/env bash
# Crea en GitHub las etiquetas, el milestone, las historias y las tareas de la Etapa 6 (Interfaz v2).
# Fuente: docs/planes/etapa-6-interfaz-v2.md (§7.1, §7.2 y §11).
#
# Uso:
#   scripts/crear-issues-v2.sh            # solo muestra lo que haría (prueba en seco)
#   scripts/crear-issues-v2.sh --aplicar  # lo crea de verdad (necesita `gh auth login`)
#
# Es seguro repetirlo: salta etiquetas, milestone e issues que ya existen (por título exacto).
set -euo pipefail
# Works with the bash 3.2 that ships with macOS: no associative arrays.

APPLY=false
[[ "${1:-}" == "--aplicar" ]] && APPLY=true
MILESTONE="Etapa 6 · Interfaz v2"
PLAN="docs/planes/etapa-6-interfaz-v2.md"

run() { if $APPLY; then "$@"; else printf '  [en seco]'; printf ' %q' "$@"; echo; fi; }

echo "== Etiquetas"
labels=(
  "tipo:historia|5b2a5e" "tipo:tarea|7d4a80" "tipo:arreglo|b23a48" "tipo:idea|b8873a"
  "etapa:6|2b1530"
  "area:inicio|e5f3ec" "area:vender|e5f3ec" "area:historial|e5f3ec" "area:por-cobrar|e5f3ec"
  "area:inventario|e5f3ec" "area:perfil|e5f3ec" "area:guias|e5f3ec" "area:base|e5f3ec"
  "prioridad:debe|b23a48" "prioridad:deberia|a86a12" "prioridad:podria|7a6f80"
)
for l in "${labels[@]}"; do run gh label create "${l%%|*}" --color "${l##*|}" --force; done

echo "== Milestone"
if $APPLY; then
  if ! gh api "repos/{owner}/{repo}/milestones?state=all" --jq '.[].title' | grep -Fxq "$MILESTONE"; then
    gh api "repos/{owner}/{repo}/milestones" -f title="$MILESTONE" -f description="Ver $PLAN" >/dev/null
  fi
else
  echo "  [en seco] crear milestone \"$MILESTONE\" si no existe"
fi

existing_number() { # título exacto → número o vacío
  gh issue list --state all --limit 300 --json number,title \
    --jq ".[] | select(.title == \"$1\") | .number" | head -n1
}

create_issue() { # título, cuerpo, etiquetas (coma) → imprime número
  local title="$1" body="$2" labels="$3" n=""
  if $APPLY; then
    n=$(existing_number "$title")
    if [[ -z "$n" ]]; then
      url=$(gh issue create --title "$title" --body "$body" --label "$labels" --milestone "$MILESTONE")
      n="${url##*/}"
    fi
    echo "$n"
  else
    echo "  [en seco] issue \"$title\" [$labels]" >&2
    echo "?"
  fi
}

echo "== Historias"
stories=(
  "V2-H01|Moverme sin perderme|area:perfil|§7.2 V2-H01 · RF-NAV-01 a 03 · ADR-044"
  "V2-H02|Cobrar en un solo lugar|area:por-cobrar|§7.2 V2-H02 · RF-VTA-01 a 04 · RF-NAV-04 · ADR-045"
  "V2-H03|Ver cómo va el negocio de un vistazo|area:inicio|§7.2 V2-H03 · RF-DSH-02 a 10 · ADR-046"
  "V2-H04|Practicar sin miedo|area:guias|§7.2 V2-H04 · RF-GUI-01 a 09 · ADR-047"
  "V2-H05|Preguntas que entiendo|area:vender|§7.2 V2-H05 · tabla 4.5"
  "V2-H06|Aprovechar la computadora|area:base|§7.2 V2-H06 · RF-RSP-01 a 03 · ADR-049"
  "V2-H07|Lo importante primero|area:base|§7.2 V2-H07 · sección 5 · ADR-048"
)
for s in "${stories[@]}"; do
  IFS='|' read -r id name area ref <<<"$s"
  body="Historia y criterios de aceptación: \`$PLAN\`, $ref.

Prototipo de referencia: \`docs/prototipo/v3.html\`."
  printf -v "STORY_${id//-/_}" '%s' "$(create_issue "$id · $name" "$body" "tipo:historia,etapa:6,prioridad:debe,$area")"
done

echo "== Tareas"
tasks=(
  "F11-T01|Tokens nuevos y radios; contraste AA|V2-H07|area:base|S|feat/stage-6-design-tokens"
  "F11-T02|Componentes base y página de muestra|V2-H07|area:base|M|feat/stage-6-design-tokens"
  "F11-T03|Cinco secciones y barra flotante; redirección de /perfil|V2-H01|area:perfil|M|feat/stage-6-navigation"
  "F11-T04|Perfil como hoja desde el avatar|V2-H01|area:perfil|M|feat/stage-6-navigation"
  "F11-T05|Hoja única de venta; redirección de ?cuenta=|V2-H02|area:por-cobrar|L|feat/stage-6-sale-sheet"
  "F11-T06|Cliente: tarjeta que abre la ficha; corregir solo en la ficha|V2-H02|area:historial|S|feat/stage-6-sale-sheet"
  "F11-T07|Migración de get_analytics (1, 7, 30; periodo anterior; por hora) + pgTAP|V2-H03|area:inicio|M|feat/stage-6-dashboard"
  "F11-T08|Tablero de Inicio|V2-H03|area:inicio|L|feat/stage-6-dashboard"
  "F11-T09|Vender, Cobrar, Agregar stock y Editar producto con textos nuevos|V2-H05|area:vender|M|feat/stage-6-sections"
  "F11-T10|Historial, Por cobrar e Inventario con componentes nuevos|V2-H07|area:historial|M|feat/stage-6-sections"
  "F11-T11|Motor de guías interactivas|V2-H04|area:guias|L|feat/stage-6-guides"
  "F11-T12|Modo práctica: sin escrituras y restauración|V2-H04|area:guias|M|feat/stage-6-guides"
  "F11-T13|Reescribir las 9 guías; E2E guides-practice|V2-H04|area:guias|M|feat/stage-6-guides"
  "F11-T14|Diseño adaptable desde 900 px; E2E layout-desktop|V2-H06|area:base|M|feat/stage-6-responsive"
  "F11-T15|Revisión contra los principios; 360 y 1 440 px|V2-H07|area:base|S|chore/stage-6-hardening"
  "F11-T16|Prueba con la familia (RNF-01)|V2-H07|area:base|M|chore/stage-6-hardening"
  "F11-T17|Actualizar requerimientos, glosario, ADR y avance|V2-H07|area:base|S|chore/stage-6-hardening"
)
for t in "${tasks[@]}"; do
  IFS='|' read -r id name story area size branch <<<"$t"
  story_var="STORY_${story//-/_}"
  body="Historia: #${!story_var}
Detalle: \`$PLAN\` §7.1 ($id).
Tamaño: $size · Rama: \`$branch\`"
  n=$(create_issue "$id · $name" "$body" "tipo:tarea,etapa:6,$area")
  tasks_var="TASKS_${story//-/_}"
  printf -v "$tasks_var" '%s- [ ] #%s %s\n' "${!tasks_var:-}" "$n" "$id"
done

echo "== Listas de tareas en cada historia"
for s in "${stories[@]}"; do
  id="${s%%|*}"
  story_var="STORY_${id//-/_}"
  tasks_var="TASKS_${id//-/_}"
  n="${!story_var}"
  if $APPLY; then
    current=$(gh issue view "$n" --json body --jq .body)
    if ! grep -q "^## Tareas" <<<"$current"; then
      gh issue edit "$n" --body "$current

## Tareas
${!tasks_var:-}"
    fi
  else
    echo "  [en seco] agregar a $id:"; printf '%s' "${!tasks_var:-}" | sed 's/^/      /'
  fi
done

echo "Listo. $($APPLY && echo 'Creado en GitHub.' || echo 'Nada se creó: corre con --aplicar para crearlo.')"
