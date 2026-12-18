-- CreateTable
CREATE TABLE `pessoas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(200) NOT NULL,
    `cpf` VARCHAR(11) NOT NULL,
    `telefone` VARCHAR(11) NOT NULL,
    `email` VARCHAR(250) NOT NULL,
    `matricula` INTEGER NULL,
    `senha` VARCHAR(150) NOT NULL,
    `tipo_usuario` ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    `token_recuperacao` VARCHAR(64) NULL,
    `token_recuperacao_expira_em` DATETIME(3) NULL,
    `ativo` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `pessoas_cpf_key`(`cpf`),
    UNIQUE INDEX `pessoas_email_key`(`email`),
    UNIQUE INDEX `pessoas_matricula_key`(`matricula`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `logs` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `usuario_id` INTEGER NULL,
    `email_matricula` VARCHAR(120) NULL,
    `dataHora` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `acao` ENUM('login', 'senha_recuperacao', 'senha_troca') NOT NULL,
    `status` ENUM('sucesso', 'falha') NOT NULL,
    `ip` VARCHAR(20) NULL,
    `navegador` VARCHAR(20) NULL,
    `sistema` VARCHAR(15) NULL,

    INDEX `fk_acesso_usuario`(`usuario_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `veiculo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome_veiculo` VARCHAR(150) NOT NULL,
    `placa_veiculo` VARCHAR(7) NOT NULL,
    `manutencao` VARCHAR(150) NULL,
    `km_atual` INTEGER NOT NULL,
    `ultima_manutencao_km` INTEGER NULL,
    `ultima_manutencao_data` DATE NULL,
    `proxima_manutencao_km` INTEGER NULL,
    `proxima_manutencao_data` DATE NULL,
    `status` ENUM('em_dia', 'vencida', 'atencao') NOT NULL,
    `intervalo_km` INTEGER NULL,
    `intervalo_meses` INTEGER NULL,
    `observacoes` TINYTEXT NULL,
    `data_infracao` DATE NULL,
    `n_do_auto` VARCHAR(50) NULL,
    `cod_renainf` VARCHAR(50) NULL,
    `data_emissao` DATE NULL,
    `motorista` VARCHAR(150) NULL,
    `vencimento` DATE NULL,
    `categoria_minima_cnh` ENUM('a', 'b', 'c', 'd', 'e') NULL,
    `marca_veiculo` VARCHAR(100) NULL,
    `modelo` VARCHAR(100) NULL,
    `ano_fabricacao_veiculo` YEAR NULL,
    `renavam` VARCHAR(11) NULL,
    `n_crv` VARCHAR(20) NULL,
    `n_seguranca_crv` VARCHAR(20) NULL,
    `cod_seguranca_crv` VARCHAR(20) NULL,
    `tipo_veiculo` VARCHAR(150) NULL,
    `chassi` VARCHAR(100) NULL,
    `cor` VARCHAR(40) NULL,
    `potencia_cilindrada` VARCHAR(50) NULL,
    `motor` VARCHAR(70) NULL,
    `carroceria` VARCHAR(50) NULL,
    `exercicio` YEAR NULL,
    `secretaria` VARCHAR(40) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `motoristas` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(150) NOT NULL,
    `cpf` VARCHAR(11) NOT NULL,
    `data_nascimento` DATE NOT NULL,
    `matricula` VARCHAR(20) NOT NULL,
    `n_registro_cnh` VARCHAR(11) NOT NULL,
    `categoria` VARCHAR(9) NOT NULL,
    `validade` DATE NOT NULL,
    `situacao` ENUM('valida', 'atencao', 'vencida') NOT NULL,
    `primeira_habilitacao` DATE NOT NULL,
    `data_emissao` DATE NOT NULL,
    `secretaria` VARCHAR(150) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checklist` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome_motorista` VARCHAR(150) NOT NULL,
    `matricula` VARCHAR(10) NOT NULL,
    `placa_veiculo` VARCHAR(10) NOT NULL,
    `quilometragem` INTEGER NOT NULL,
    `tem_defeito` BOOLEAN NOT NULL DEFAULT false,
    `defeito_selecionado` VARCHAR(100) NULL,
    `detalhes_defeitos` TINYTEXT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `checklist_avarias_fotos` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `checklist_id` INTEGER NOT NULL,
    `mime_type` VARCHAR(50) NOT NULL DEFAULT 'image/webp',
    `dados` MEDIUMBLOB NOT NULL,
    `criado_em` DATETIME(0) NULL DEFAULT CURRENT_TIMESTAMP(0),

    INDEX `idx_checklist_id`(`checklist_id`),
    INDEX `idx_criado_em`(`criado_em`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `logs` ADD CONSTRAINT `fk_acesso_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `pessoas`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `checklist_avarias_fotos` ADD CONSTRAINT `checklist_avarias_fotos_ibfk_1` FOREIGN KEY (`checklist_id`) REFERENCES `checklist`(`id`) ON DELETE CASCADE ON UPDATE RESTRICT;

