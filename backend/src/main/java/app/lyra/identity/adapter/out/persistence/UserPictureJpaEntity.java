package app.lyra.identity.adapter.out.persistence;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "user_picture")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class UserPictureJpaEntity {

    @Id
    private UUID userId;
    private byte[] content;
}
