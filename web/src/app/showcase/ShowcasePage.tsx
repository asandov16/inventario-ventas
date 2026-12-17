import { useState } from 'react';

import { AreaSpark } from '@/shared/ui/AreaSpark';
import { Button } from '@/shared/ui/Button';
import { cx } from '@/shared/ui/cx';
import { Donut } from '@/shared/ui/Donut';
import { FilterChips } from '@/shared/ui/FilterChips';
import { HeroCard } from '@/shared/ui/HeroCard';
import { IconTile, type IconTileTone } from '@/shared/ui/IconTile';
import { Segmented } from '@/shared/ui/Segmented';
import { StatTile } from '@/shared/ui/StatTile';
import { StepHeader } from '@/shared/ui/StepHeader';

import { SHOWCASE_MESSAGES as M } from '../messages.es';
import styles from './ShowcasePage.module.css';

type Width = 'phone' | 'desktop';
type Period = 'today' | 'week' | 'month';

const TONES: readonly IconTileTone[] = ['brand', 'gold', 'ok', 'warn', 'bad', 'muted', 'deep'];
const SPARK = [12000, 18500, 9000, 26000, 31000, 24500, 38000];
const CASH_PERCENT = Math.round((118500 * 100) / 184500);
const INSTALLMENTS_PERCENT = 100 - CASH_PERCENT;

/**
 * Every Interface v2 component with fictional data (Stage 6 PR 1, F11-T02), to review the
 * visual system without signing in. Only built in development and in the E2E build.
 */
export default function ShowcasePage() {
  const [width, setWidth] = useState<Width>('phone');
  const [period, setPeriod] = useState<Period>('week');
  const [chip, setChip] = useState(0);

  return (
    <main className={cx(styles.page, width === 'phone' && styles.phone)}>
      <h1 className={styles.title}>{M.title}</h1>
      <p className={styles.intro}>{M.intro}</p>
      <Segmented<Width>
        label={M.widthLabel}
        value={width}
        onChange={setWidth}
        segments={[
          { value: 'phone', label: M.widths.phone },
          { value: 'desktop', label: M.widths.desktop },
        ]}
      />

      <section className={styles.section} aria-labelledby="sc-buttons">
        <h2 id="sc-buttons">{M.buttons}</h2>
        <div className={styles.stack}>
          <Button variant="save" size="lg" block>
            {M.buttonSave}
          </Button>
          <Button variant="go" size="lg" block>
            {M.buttonGo}
          </Button>
          <Button variant="ghost" size="lg" block>
            {M.buttonGhost}
          </Button>
          <Button variant="danger" size="lg" block>
            {M.buttonDanger}
          </Button>
        </div>
        <div className={styles.row}>
          <Button variant="go">{M.buttonSmall}</Button>
          <Button variant="save" disabled>
            {M.buttonDisabled}
          </Button>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sc-controls">
        <h2 id="sc-controls">{M.controls}</h2>
        <Segmented<Period>
          label={M.periodLabel}
          value={period}
          onChange={setPeriod}
          segments={[
            { value: 'today', label: M.periods.today },
            { value: 'week', label: M.periods.week },
            { value: 'month', label: M.periods.month },
          ]}
        />
        <FilterChips
          label={M.chipsLabel}
          chips={M.chips.map((label, index) => ({
            key: label,
            label,
            selected: chip === index,
            onToggle: () => {
              setChip(index);
            },
          }))}
        />
      </section>

      <section className={styles.section} aria-labelledby="sc-cards">
        <h2 id="sc-cards">{M.cards}</h2>
        <div className={styles.cards}>
          <HeroCard label={M.heroLabel} value={M.heroValue} chip={M.heroChip} note={M.heroNote}>
            <AreaSpark points={SPARK} description={M.sparkDescription} />
          </HeroCard>
          <div className={styles.tiles}>
            <StatTile
              label={M.collected}
              value={M.collectedValue}
              note={M.collectedNote}
              bar={{ percent: 52, tone: 'ok' }}
            />
            <StatTile label={M.profit} value={M.profitValue} note={M.profitNote} tone="bright" />
            <StatTile label={M.average} value={M.averageValue} tone="gold" />
            <StatTile
              label={M.owed}
              value={M.owedValue}
              note={M.owedNote}
              bar={{ percent: 60, tone: 'warn' }}
            />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="sc-icons">
        <h2 id="sc-icons">{M.icons}</h2>
        <ul className={styles.icons}>
          {TONES.map((tone, index) => (
            <li key={tone}>
              <IconTile tone={tone}>★</IconTile>
              <IconTile tone={tone} size="sm">
                ★
              </IconTile>
              <span>{M.iconTones[index]}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="sc-steps">
        <h2 id="sc-steps">{M.steps}</h2>
        <StepHeader number={1} title={M.stepWho} hint={M.stepWhoHint} done />
        <StepHeader number={2} title={M.stepHow} />
      </section>

      <section className={styles.section} aria-labelledby="sc-charts">
        <h2 id="sc-charts">{M.charts}</h2>
        <div className={styles.donutCard}>
          <h3>{M.howTheyPay}</h3>
          <div className={styles.donutRow}>
            <Donut
              segments={[
                { key: 'cash', value: 118500, tone: 'brand' },
                { key: 'installments', value: 66000, tone: 'gold' },
              ]}
              centerValue={M.donutCenter}
              centerLabel={M.donutCenterLabel}
              description={M.donutDescription}
            />
            <ul className={styles.legend}>
              <li className={styles.legendBrand}>{M.legendCash(CASH_PERCENT)}</li>
              <li className={styles.legendGold}>{M.legendInstallments(INSTALLMENTS_PERCENT)}</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
