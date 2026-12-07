/**
 * O selo de "em breve" do que ainda está em construção.
 *
 * É texto, não ícone: dentro de um link ele entra no nome acessível
 * ("Revendedores, em breve"), e quem usa leitor de tela fica sabendo antes
 * de tocar. A vírgula escondida existe para o leitor fazer a pausa — sem ela
 * o nome vira "Revendedoresem breve".
 */
export function SeloEmBreve() {
	return (
		<span className="lj-em-breve">
			<span className="sr-only">, </span>
			em breve
		</span>
	);
}
