-- CreateIndex
CREATE INDEX `idx_veiculo_placa` ON `veiculo`(`placa_veiculo`);

-- CreateIndex
CREATE INDEX `idx_veiculo_status` ON `veiculo`(`status`);

-- CreateIndex
CREATE INDEX `idx_motoristas_matricula` ON `motoristas`(`matricula`);

-- CreateIndex
CREATE INDEX `idx_motoristas_situacao` ON `motoristas`(`situacao`);

-- CreateIndex
CREATE INDEX `idx_motoristas_validade` ON `motoristas`(`validade`);

-- CreateIndex
CREATE INDEX `idx_checklist_criado_em` ON `checklist`(`criado_em`);

-- CreateIndex
CREATE INDEX `idx_checklist_tem_defeito` ON `checklist`(`tem_defeito`);

-- CreateIndex
CREATE INDEX `idx_checklist_placa` ON `checklist`(`placa_veiculo`);
