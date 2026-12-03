import { StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/tokens';
import type { ProducerSummary } from '../hooks';

const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export function WeeklyScheduleChart({
  schedule,
}: {
  schedule: ProducerSummary['relatorio_semanal'];
}) {
  const max = Math.max(
    1,
    ...schedule.flatMap((day) => [day.concluidas, day.pendentes]),
  );
  return (
    <View style={styles.card}>
      <View style={styles.chart}>
        {schedule.map((day) => (
          <View
            key={day.data}
            style={styles.column}
            accessible
            accessibilityLabel={`${days[day.dia_semana - 1]}: ${day.concluidas} concluídas, ${day.pendentes} pendentes`}
          >
            <View style={styles.bars}>
              <View style={styles.series}>
                <Text style={styles.count}>{day.concluidas}</Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      { height: (day.concluidas / max) * 68 },
                    ]}
                  />
                </View>
              </View>
              <View style={styles.series}>
                <Text style={styles.count}>{day.pendentes}</Text>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      styles.pendingBar,
                      { height: (day.pendentes / max) * 68 },
                    ]}
                  />
                </View>
              </View>
            </View>
            <Text style={styles.day}>{days[day.dia_semana - 1]}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.dot} />
        <Text style={styles.caption}>Concluídas</Text>
        <View style={[styles.dot, styles.pendingBar]} />
        <Text style={styles.caption}>Pendentes</Text>
      </View>
      <Text style={styles.note}>
        Semana atual, por data prevista de entrega.
      </Text>
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  chart: { flexDirection: 'row', gap: 8 },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  bars: { flexDirection: 'row', gap: 2 },
  series: { flex: 1, alignItems: 'center', gap: 6 },
  count: {
    fontFamily: theme.fonts.semibold,
    fontSize: 10,
    color: theme.colors.heading,
  },
  track: {
    height: 72,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: '#AABCA2',
  },
  bar: {
    width: '100%',
    maxWidth: 12,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: '#64A249',
  },
  pendingBar: { backgroundColor: '#E6A21A' },
  day: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    color: theme.colors.muted,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#64A249' },
  caption: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    color: theme.colors.heading,
  },
  note: {
    fontFamily: theme.fonts.regular,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    color: theme.colors.textSecondary,
  },
});
