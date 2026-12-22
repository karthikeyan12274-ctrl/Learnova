package learning.example.demo.repository;
import learning.example.demo.model.YoutubeChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List; import java.util.UUID;
public interface YoutubeChannelRepository extends JpaRepository<YoutubeChannel,UUID>{List<YoutubeChannel> findByApprovedTrueAndVisibleTrueOrderByNameAsc();}
