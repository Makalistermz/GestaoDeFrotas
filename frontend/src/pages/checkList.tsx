import brasao from '../assets/brasao.webp'
import iconTransportes from '../assets/sectran.png'
import '../css/checkList.css'

export default function CheckList() {
    return (
        <header className='cab_check-list display-flex'>
            <div className='cab_icon_check-list'>
                <img 
                    src={brasao} 
                    alt="Brasão da prefeitura" 
                    className='icon_check-list'
                    height={48}
                />
            </div>

            <div className='cab_texto_check-list display-flex'>
                <h1>Santa Maria de Jetibá</h1>
                <span>Check-List</span>
            </div>

            <div className='cab_icon_check-list'>
                <img 
                    src={iconTransportes} 
                    alt="Icone da secretaria de transportes" 
                    className='icon_check-list'
                    height={48}
                />
            </div>
        </header>
    );
};