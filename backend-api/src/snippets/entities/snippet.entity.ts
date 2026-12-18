import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('snippets')
export class Snippet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('text')
  content: string;

  @Column()
  title: string;

  @Column('text')
  explanation_my: string;

  @Column('text', { array: true, default: '{}' })
  tags: string[];

  @Column({ type: 'float4', array: true, nullable: true, select: false })
  embedding: number[];

  @CreateDateColumn()
  createdAt: Date;
}
