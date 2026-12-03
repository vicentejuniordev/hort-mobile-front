import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import { useFocusedResource } from '@/shared/lib/useFocusedResource';
import { sessionManager } from '@/shared/session/runtime';
import { useSession } from '@/shared/session/SessionProvider';
import { theme } from '@/shared/theme/tokens';
import { PublicScreen } from '@/shared/ui/PublicScreen';
import { Button } from '@/shared/ui/Button';
import { NoticeDialog } from '@/shared/ui/NoticeDialog';
import { AccountAction } from '../components/AccountAction';
import { AccountHeader } from '../components/AccountHeader';
import { accountStyles as common } from '../components/AccountPage';
import { ModeSwitch } from '../components/ModeSwitch';
import { DeletionLink } from '../components/DeletionLink';

const loadAccount = (signal: AbortSignal) =>
  sessionManager.refreshAccount(signal);

export default function AccountScreen() {
  const { data, error, loading, reload } = useFocusedResource(loadAccount);
  const { session } = useSession();
  const [notice, setNotice] = useState('');
  const isProducer =
    session?.mode === 'produtor' && session.user.perfis.includes('produtor');
  const account = data ?? session?.user;
  const isCustomer =
    session?.mode === 'cliente' && session.user.perfis.includes('cliente');

  return (
    <PublicScreen backgroundColor={theme.colors.surface}>
      <AccountHeader fallback={isProducer ? '/(produtor)/resumo' : '/'} />
      <View style={styles.profile}>
        <Image
          source={
            isProducer
              ? require('../../../../assets/producer-account/garden-default.jpg')
              : require('../../../../assets/account/profile-illustration.png')
          }
          contentFit="cover"
          accessible={false}
          style={styles.avatar}
        />
        <Text accessibilityRole="header" style={styles.name}>
          {account?.nome ?? 'Sua conta'}
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {session?.mode === 'produtor'
              ? 'Perfil de produtor'
              : 'Perfil de cliente'}
          </Text>
        </View>
      </View>
      <View testID="account-profile-content" style={styles.content}>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Seus dados
          </Text>
          {loading ? (
            <View style={styles.loading}>
              <ActivityIndicator
                accessibilityLabel="Carregando sua conta"
                color={theme.colors.primary}
              />
              <Text style={styles.value}>Atualizando seus dados…</Text>
            </View>
          ) : error ? (
            <View style={common.errorBox}>
              <Text accessibilityRole="alert" style={common.error}>
                Não foi possível consultar sua conta. Verifique a conexão e
                tente novamente.
              </Text>
              <Button label="Tentar novamente" onPress={() => void reload()} />
            </View>
          ) : account ? (
            <View style={styles.details}>
              <View style={styles.field}>
                <Text style={styles.label}>E-mail</Text>
                <Text selectable style={styles.value}>
                  {account.email}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.field}>
                <Text style={styles.label}>Perfis da conta</Text>
                <Text style={styles.value}>
                  {account.perfis.length
                    ? account.perfis
                        .map((profile) =>
                          profile === 'cliente' ? 'Cliente' : 'Produtor',
                        )
                        .join(' · ')
                    : 'Sem perfil disponível'}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
        {isProducer && (
          <>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                Gerenciar horta
              </Text>
              <AccountAction
                title="Editar Perfil"
                description="Informações sobre a atualização dos seus dados."
                icon={require('../../../../assets/account/profile.svg')}
                onPress={() =>
                  setNotice(
                    'A edição do nome e dos dados do perfil ainda não está disponível. Você pode gerenciar seus endereços em Meus endereços.',
                  )
                }
              />
              <AccountAction
                title="Meus produtos"
                description="Cadastre e organize os produtos da sua horta."
                href="/(produtor)/produtos"
                icon={require('../../../../assets/account/baskets.svg')}
              />
              <AccountAction
                title="Meus planos"
                description="Gerencie seus planos, cestas e publicações."
                href="/(produtor)/planos"
                icon={require('../../../../assets/account/subscriptions.svg')}
              />
              <AccountAction
                title="Horários de funcionamento"
                description="Horários ainda indisponíveis no app."
                icon={require('../../../../assets/account/hours.svg')}
                onPress={() =>
                  setNotice(
                    'Os horários de funcionamento ainda não estão disponíveis no app.',
                  )
                }
              />
            </View>
            <View style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>
                Finanças e entregas
              </Text>
              <AccountAction
                title="Entregas e ganhos"
                description="Confirme entregas e registre os valores recebidos."
                href="/(produtor)/resumo/entregas"
                icon={require('../../../../assets/account/deliveries.svg')}
              />
              <AccountAction
                title="Repasses e conta bancária"
                description="Pagamentos e transferências ainda indisponíveis."
                icon={require('../../../../assets/account/payments.svg')}
                onPress={() =>
                  setNotice(
                    'Repasses e conta bancária ainda não estão disponíveis. O app não realiza pagamentos ou transferências.',
                  )
                }
              />
              <AccountAction
                title="Histórico de assinaturas"
                description="Consulta de assinaturas ainda indisponível."
                icon={require('../../../../assets/account/subscriptions.svg')}
                onPress={() =>
                  setNotice(
                    'O histórico de assinaturas do produtor ainda não está disponível no app.',
                  )
                }
              />
            </View>
          </>
        )}
        {isCustomer && (
          <View style={styles.section}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Minha atividade
            </Text>
            <AccountAction
              title="Minhas cestas"
              description="Acompanhe suas cestas e próximas entregas."
              href="/(cliente)/assinaturas"
              icon={require('../../../../assets/account/baskets.svg')}
            />
            <AccountAction
              title="Minhas assinaturas"
              description="Consulte valores, histórico e gerencie seus planos."
              href="/(cliente)/perfil/assinaturas"
              icon={require('../../../../assets/account/subscriptions.svg')}
            />
            <AccountAction
              title="Agenda de entregas"
              description="Veja as datas e organize seus recebimentos."
              href="/(cliente)/agenda"
              icon={require('../../../../assets/account/deliveries.svg')}
            />
          </View>
        )}
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Endereços
          </Text>
          <AccountAction
            title="Meus endereços"
            description="Consulte, adicione ou atualize seus endereços."
            href="/enderecos"
            icon={require('../../../../assets/account/address.svg')}
          />
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Acesso e segurança
          </Text>
          <AccountAction
            title="Redefinir senha por e-mail"
            description="Receba um link para criar uma nova senha."
            href="/recuperar-senha"
            icon={require('../../../../assets/account/security.svg')}
          />
          <ModeSwitch />
        </View>
        <View style={styles.sessionActions}>
          <SignOutButton />
          <DeletionLink />
        </View>
      </View>
      <NoticeDialog
        title="Disponibilidade"
        visible={!!notice}
        message={notice}
        onClose={() => setNotice('')}
      />
    </PublicScreen>
  );
}

const styles = StyleSheet.create({
  profile: {
    paddingTop: 10,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 61,
    height: 61,
    borderRadius: 42,
    borderWidth: 1.4,
    borderColor: theme.colors.primary,
  },
  name: {
    fontFamily: theme.fonts.medium,
    fontSize: 18,
    lineHeight: 28,
    color: theme.colors.text,
    textAlign: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: theme.colors.successBackground,
  },
  badgeText: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    lineHeight: 18,
    color: theme.colors.primaryPressed,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    gap: 24,
  },
  section: { gap: 12 },
  sectionTitle: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 20,
    color: theme.colors.primaryPressed,
  },
  details: {
    padding: 16,
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.profileBackground,
  },
  field: { gap: 4 },
  label: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
  },
  value: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 22,
    color: theme.colors.heading,
    flexShrink: 1,
  },
  divider: { height: 1, backgroundColor: theme.colors.divider },
  loading: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  sessionActions: {
    gap: 8,
    borderTopWidth: 1,
    borderColor: theme.colors.divider,
    paddingTop: 24,
  },
});
