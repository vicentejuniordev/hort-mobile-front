import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Text, View } from 'react-native';
import { useFocusedResource } from '@/shared/lib/useFocusedResource';
import { sessionManager } from '@/shared/session/runtime';
import { Button } from '@/shared/ui/Button';
import { Input, type InputRef } from '@/shared/ui/Input';
import { NoticeDialog } from '@/shared/ui/NoticeDialog';
import { theme } from '@/shared/theme/tokens';
import { SignOutButton } from '@/features/auth/components/SignOutButton';
import {
  AccountPage,
  accountStyles as styles,
} from '../components/AccountPage';
import { accountDeletion, loadDeletionPolicy } from '../deletionApi';
import { deletionFailure } from '../deletion';

export default function AccountDeletionScreen() {
  const policy = useFocusedResource(loadDeletionPolicy);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<ReturnType<
    typeof deletionFailure
  > | null>(null);
  const [localError, setLocalError] = useState('');
  const passwordRef = useRef<InputRef>(null);
  const confirmationRef = useRef<InputRef>(null);
  const mounted = useRef(true);
  const flight = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const blocked =
    busy ||
    policy.loading ||
    !policy.data ||
    !!policy.error ||
    !!problem?.uncertain;
  function review() {
    if (blocked || flight.current) return;
    if (!password || confirmation !== 'EXCLUIR') {
      setLocalError('Informe a senha atual e digite EXCLUIR para continuar.');
      requestAnimationFrame(() =>
        (password ? confirmationRef : passwordRef).current?.focus(),
      );
      return;
    }
    setLocalError('');
    Keyboard.dismiss();
    setConfirming(true);
  }
  async function submit() {
    if (blocked || flight.current || !confirming || !policy.data) return;
    flight.current = true;
    setBusy(true);
    setConfirming(false);
    setProblem(null);
    const input = {
      password,
      confirmacao: confirmation as 'EXCLUIR',
      versao: policy.data.versao,
    };
    setPassword('');
    try {
      // Keep the operation alive if the screen closes: a confirmed removal still clears its session.
      await accountDeletion.submit(input);
    } catch (error) {
      if (mounted.current) setProblem(deletionFailure(error));
    } finally {
      flight.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  async function verify() {
    if (flight.current) return;
    flight.current = true;
    setBusy(true);
    try {
      await sessionManager.refreshAccount();
      if (mounted.current) {
        setProblem(null);
        setConfirmation('');
        await policy.reload();
      }
    } catch {
      // Preserve uncertainty unless the authenticated account can be read again.
    } finally {
      flight.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return (
    <AccountPage
      title="Excluir minha conta"
      subtitle="Leia os efeitos antes de continuar. Esta ação é definitiva."
    >
      {policy.loading && (
        <ActivityIndicator
          accessibilityLabel="Consultando efeitos da exclusão"
          color={theme.colors.primary}
        />
      )}
      {!!policy.error && (
        <View style={styles.errorBox}>
          <Text accessibilityRole="alert" style={styles.error}>
            {deletionFailure(policy.error).message}
          </Text>
          <Button
            label="Consultar efeitos novamente"
            onPress={() => void policy.reload()}
          />
        </View>
      )}
      {policy.data && (
        <>
          <Text style={styles.heading}>
            Prazo: imediatamente após a confirmação
          </Text>
          {policy.data.efeitos.map((effect, index) => (
            <Text key={index} style={styles.text}>
              {effect}
            </Text>
          ))}
          <Text accessibilityRole="header" style={styles.heading}>
            Histórico e retenção
          </Text>
          <Text style={styles.text}>{policy.data.retencao}</Text>
          <Input
            ref={passwordRef}
            label="Senha atual"
            secureTextEntry
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect={false}
            value={password}
            editable={!blocked}
            onChangeText={setPassword}
            error={problem?.password}
            returnKeyType="next"
            onSubmitEditing={() => confirmationRef.current?.focus()}
          />
          <Input
            ref={confirmationRef}
            label="Digite EXCLUIR para confirmar"
            autoCapitalize="characters"
            autoCorrect={false}
            value={confirmation}
            editable={!blocked}
            onChangeText={setConfirmation}
            error={problem?.confirmacao}
            returnKeyType="done"
            onSubmitEditing={review}
          />
          {!!localError && (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.error}
            >
              {localError}
            </Text>
          )}
          {!!problem && (
            <Text
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.error}
            >
              {problem.message}
            </Text>
          )}
          {problem?.uncertain && (
            <>
              <Button
                label="Verificar minha conta"
                loading={busy}
                onPress={() => void verify()}
              />
              <SignOutButton />
            </>
          )}
          <Button
            label={busy ? 'Aguarde…' : 'Revisar exclusão'}
            disabled={blocked}
            loading={busy}
            onPress={review}
            style={{ backgroundColor: theme.colors.error }}
          />
          <Text style={styles.text}>
            Voltar sem confirmar não envia uma solicitação de exclusão.
          </Text>
        </>
      )}
      <NoticeDialog
        visible={confirming}
        title="Excluir definitivamente?"
        message="A exclusão será imediata e vale para ambos os perfis. As assinaturas afetadas serão canceladas e o acesso será encerrado em todos os dispositivos. Não será possível desfazer."
        onClose={() => setConfirming(false)}
        closeLabel="Manter minha conta"
        action={{
          label: 'Excluir definitivamente',
          onPress: () => void submit(),
          destructive: true,
        }}
      />
    </AccountPage>
  );
}
