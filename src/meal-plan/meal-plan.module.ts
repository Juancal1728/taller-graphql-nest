import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { UserModule } from '../user/user.module';
import { MealPlanEntry } from './entities/meal-plan-entry.entity';
import { MealPlan } from './entities/meal-plan.entity';
import { MealPlanResolver } from './meal-plan.resolver';
import { MealPlanService } from './meal-plan.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MealPlan, MealPlanEntry]),
    CatalogModule,
    UserModule,
  ],
  providers: [MealPlanService, MealPlanResolver],
})
export class MealPlanModule {}
