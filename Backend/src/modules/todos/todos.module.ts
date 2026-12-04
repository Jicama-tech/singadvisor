import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Todo, TodoSchema } from './entities/todo.entity';
import { Registration, RegistrationSchema } from '../registrations/entities/registration.entity';
import { Training, TrainingSchema } from '../trainings/entities/training.entity';
import { TodosController } from './todos.controller';
import { TodosService } from './todos.service';

@Module({
  imports: [MongooseModule.forFeature([
      { name: Todo.name, schema: TodoSchema },
      { name: Registration.name, schema: RegistrationSchema },
      { name: Training.name, schema: TrainingSchema },
    ])],
  controllers: [TodosController],
  providers: [TodosService],
})
export class TodosModule {}
